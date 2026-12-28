import { IRenderer } from "./interfaces"
import { ScoreStorm } from "./ScoreStorm"
import { BBox, IGraphical } from "./graphical/interfaces"
import { EditorManager } from "./EditorManager"
import { Score } from "./model/Score"
import { Beat } from "./model/Beat"
import { FlowLayout, ILayout } from "./layouts"
import { GraphicalScore, Page } from "./graphical/GraphicalScore"
import { GraphicalMeasure } from "./graphical/GraphicalMeasure"
import { GraphicalGlobalMeasure } from "./graphical/GraphicalGlobalMeasure"
import { GraphicalGlobalBeat } from "./graphical/GraphicalGlobalBeat"
import { GraphicalNoteEvent } from "./graphical/GraphicalNoteEvent"
import { GraphicalRestEvent } from "./graphical/GraphicalRestEvent"
import { GraphicalBeam } from "./graphical/GraphicalBeam"
import { GraphicalInstrument } from "./graphical/GraphicalInstrument"
import { InteractionEventMap } from "./events"

/**
 * Main class responsible for rendering music score.
 */
class RenderManager {
  scoreStorm: ScoreStorm
  private renderer!: IRenderer
  private editorManager: EditorManager
  private layout!: ILayout
  private y: number = 0
  private currentPageIndex: number = 0

  // Owns the graphical tree — rebuilt on every render call via buildGraphical()
  private graphicalScore!: GraphicalScore

  constructor(scoreStorm: ScoreStorm) {
    this.scoreStorm = scoreStorm
    this.editorManager = new EditorManager()
    this.layout = new FlowLayout()
  }

  getGraphicalScore(): GraphicalScore | undefined {
    return this.graphicalScore
  }

  /**
   * Builds the complete graphical tree from the score model.
   * Uses a local beatMap to wire beat graphicals into the global beat tree
   * without requiring any persistent map.
   */
  private buildGraphical(score: Score): GraphicalScore {
    const graphicalScore = new GraphicalScore()

    // local map used only during build to correlate beats with their graphicals
    const beatMap = new Map<Beat, GraphicalNoteEvent | GraphicalRestEvent>()

    for (const instrument of score.instruments) {
      const graphicalInstrument = new GraphicalInstrument()
      for (const measure of instrument.measures) {
        const graphicalMeasure = new GraphicalMeasure(measure)
        for (const beat of measure.events) {
          const graphicalBeat = beat.notes
            ? new GraphicalNoteEvent(beat)
            : new GraphicalRestEvent(beat)
          graphicalMeasure.events.push(graphicalBeat)
          beatMap.set(beat, graphicalBeat)
        }
        for (const beam of measure.beams) {
          const graphicalBeam = GraphicalBeam.create(beam, beatMap)
          if (graphicalBeam) {
            graphicalMeasure.beams.push(graphicalBeam)
          }
        }
        graphicalInstrument.measures.push(graphicalMeasure)
      }
      graphicalScore.instruments.push(graphicalInstrument)
    }

    for (const globalMeasure of score.globalMeasures) {
      const graphicalGlobalMeasure = new GraphicalGlobalMeasure(globalMeasure)
      for (const globalBeat of globalMeasure.globalBeats) {
        const graphicalGlobalBeat = new GraphicalGlobalBeat(globalBeat)
        for (const beat of globalBeat.beats) {
          const graphicalBeat = beatMap.get(beat)!
          graphicalGlobalBeat.beats.push(graphicalBeat)
          graphicalGlobalMeasure.globalBeatByBeat.set(graphicalBeat, graphicalGlobalBeat)
        }
        graphicalGlobalMeasure.globalBeats.push(graphicalGlobalBeat)
      }
      graphicalScore.globalMeasures.push(graphicalGlobalMeasure)
    }

    return graphicalScore
  }

  setRenderer(renderer: IRenderer) {
    if (this.renderer) {
      // eslint-disable-next-line no-console
      console.log("destroying...")
      this.renderer.destroy()
    }
    this.renderer = renderer
  }

  getRenderer() {
    return this.renderer
  }

  destroy() {
    if (this.renderer) {
      this.renderer.destroy()
    }
  }

  setLayout(layout: ILayout) {
    this.layout = layout
  }

  getLayout(): ILayout {
    return this.layout
  }

  setInteractionEventListener<K extends keyof InteractionEventMap>(
    eventType: K,
    listener: (event: InteractionEventMap[K]) => void,
  ) {
    this.editorManager.interactionEventManager.on(eventType, listener)
  }

  dispatchInteractionEvent<K extends keyof InteractionEventMap>(eventType: K, event: InteractionEventMap[K]) {
    this.editorManager.interactionEventManager.dispatch(eventType, event)
  }

  removeInteractionEventListener<K extends keyof InteractionEventMap>(
    eventType: K,
    listener: (event: InteractionEventMap[K]) => void,
  ) {
    this.editorManager.interactionEventManager.off(eventType, listener)
  }

  render() {
    // eslint-disable-next-line no-console
    console.log("rendering...")

    const score = this.scoreStorm.getScore()

    if (!score) {
      throw new Error("Score is not set!")
    }

    if (!this.renderer) {
      throw new Error("Renderer is not set!")
    }

    if (!this.layout) {
      throw new Error("Layout is not set!")
    }

    if (!this.renderer.isInitialized) {
      // eslint-disable-next-line no-console
      console.log("initializing...")
      this.renderer.init(this.scoreStorm)
    }

    const containerWidth = this.renderer.getContainerWidth()
    // the layout decides the staff size, so set it before anything is built or measured
    this.scoreStorm.settings.setStaffSpace(this.layout.getStaffSpace(containerWidth))

    this.graphicalScore = this.buildGraphical(score)

    const pageDimensions = this.layout.getPageDimensions(containerWidth)
    const margins = this.layout.getPageMargins(containerWidth)
    const contentWidth = pageDimensions.width - margins.left - margins.right
    const rows = this.graphicalScore.calculateLineBreaks(contentWidth, this.scoreStorm.settings)
    this.graphicalScore.calculateXPositions(rows, this.scoreStorm.settings, margins.left)
    // TODO: handle errors
    this.graphicalScore.calculatePageBreaks(rows, this.scoreStorm.settings, pageDimensions.height, margins)

    // clear
    this.editorManager.clear()
    this.renderer.clear()

    for (let i = 0; i < this.graphicalScore.pages.length; i++) {
      const page = this.graphicalScore.pages[i]
      const isLastPage = i === this.graphicalScore.pages.length - 1
      this.y = 0
      this.currentPageIndex = i
      // set sizes and other stuff
      this.renderer.createPage({
        height: page.height,
        fontSize: this.scoreStorm.settings.fontSize,
        width: pageDimensions.width,
      })
      // loop through measures and draw
      this.renderPage(page, isLastPage)
    }

    // do some stuff when score is rendered
    this.renderer.postRender()
    this.editorManager.restoreSelection()
  }

  renderPage(page: Page, isLastPage: boolean) {
    this.y = 0

    for (let ri = 0; ri < page.rows.length; ri++) {
      const latestRow = ri === page.rows.length - 1 && isLastPage
      const row = page.rows[ri]

      for (let gmi = 0; gmi < row.globalMeasures.length; gmi++) {
        const latestMeasureInRow = gmi === row.globalMeasures.length - 1
        const graphicalGlobalMeasure = row.globalMeasures[gmi]

        for (let i = 0; i < row.relativeInstrumentsPosition.length; i++) {
          this.y = row.systemYPosition + row.relativeInstrumentsPosition[i]

          const graphicalMeasure = this.graphicalScore.instruments[i].measures[graphicalGlobalMeasure.globalMeasure.index]
          this.renderMeasure(graphicalMeasure, latestRow, latestMeasureInRow, graphicalGlobalMeasure)
        }
        // setting global measure vertical position and height, x is already set in the layout phase
        graphicalGlobalMeasure.height = row.systemHeight
        graphicalGlobalMeasure.y = row.systemYPosition + row.relativeInstrumentsPosition[0]
      }

      // draw start bar line
      if (row.relativeInstrumentsPosition.length > 1) {
        this.renderer.drawRect(
          row.globalMeasures[0].x,
          row.systemYPosition + row.relativeInstrumentsPosition[0],
          this.scoreStorm.settings.barLineThickness,
          row.systemYPosition +
            row.relativeInstrumentsPosition[row.relativeInstrumentsPosition.length - 1] +
            this.scoreStorm.settings.barlineHeight -
            (row.systemYPosition + row.relativeInstrumentsPosition[0]),
        )
      }
    }
  }

  renderMeasure(
    graphicalMeasure: GraphicalMeasure,
    latestRow: boolean,
    latestMeasureInRow: boolean,
    graphicalGlobalMeasure: GraphicalGlobalMeasure,
  ) {
    // draw staff lines
    graphicalMeasure.renderStaveLines(
      this.renderer,
      graphicalGlobalMeasure.x,
      this.y,
      this.scoreStorm.settings,
      graphicalGlobalMeasure.width,
    )

    this.renderMeasureContent(graphicalMeasure)

    // draw end barline
    if (latestRow && latestMeasureInRow) {
      this.renderer.drawRect(
        graphicalGlobalMeasure.x + graphicalGlobalMeasure.width - this.scoreStorm.settings.unit,
        this.y,
        this.scoreStorm.settings.barLineThickness,
        this.scoreStorm.settings.barlineHeight,
      )
      this.renderer.drawRect(
        graphicalGlobalMeasure.x + graphicalGlobalMeasure.width - this.scoreStorm.settings.barLineThickness * 3.8,
        this.y,
        this.scoreStorm.settings.barLineThickness * 3.8,
        this.scoreStorm.settings.barlineHeight,
      )
    } else {
      this.renderer.drawRect(
        graphicalGlobalMeasure.x + graphicalGlobalMeasure.width - this.scoreStorm.settings.barLineThickness,
        this.y,
        this.scoreStorm.settings.barLineThickness,
        this.scoreStorm.settings.barlineHeight,
      )
    }
  }

  renderBBox(bBox: BBox) {
    if (this.scoreStorm.settings.debug?.bBoxes) {
      this.renderer.setColor("#ff8a8a80")
      this.renderer.drawRect(bBox.x, bBox.y, bBox.width, bBox.height)
      this.renderer.setColor("black")
    }
  }

  renderMeasureContent(graphicalMeasure: GraphicalMeasure) {
    // x positions are already set in the layout phase, only the vertical position is applied here
    const staveMiddleY = this.y + this.scoreStorm.settings.midStave

    for (const attribute of [graphicalMeasure.clef, graphicalMeasure.key, graphicalMeasure.time]) {
      if (attribute) {
        this.renderElement(attribute, staveMiddleY)
      }
    }

    for (const graphicalEvent of graphicalMeasure.events) {
      this.renderElement(graphicalEvent, staveMiddleY)
    }

    // beams are not interactive, so they are not registered in the editor manager
    for (const beam of graphicalMeasure.beams) {
      beam.setY(staveMiddleY)
      beam.render(this.renderer, this.scoreStorm.settings)
    }
  }

  private renderElement(graphicalObject: IGraphical, staveMiddleY: number) {
    graphicalObject.setY(staveMiddleY, this.scoreStorm.settings)
    const bBox = graphicalObject.getBBox(this.scoreStorm.settings)
    this.renderInteractiveObject(graphicalObject, bBox)
    this.renderBBox(bBox)
  }

  renderInteractiveObject(graphicalObject: IGraphical, bBox: BBox) {
    this.editorManager.registerInteractionArea(graphicalObject, bBox, this.currentPageIndex)
    this.renderer.renderInGroup(graphicalObject, () => graphicalObject.render(this.renderer, this.scoreStorm.settings))
  }
}

export default RenderManager
