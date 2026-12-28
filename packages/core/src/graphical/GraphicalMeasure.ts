import { Settings } from "../Settings"
import { IRenderer } from "../interfaces"
import { Measure } from "../model/Measure"
import { GraphicalBeam } from "./GraphicalBeam"
import { GraphicalClef } from "./GraphicalClef"
import { GraphicalGlobalMeasure } from "./GraphicalGlobalMeasure"
import { GraphicalKeySignature } from "./GraphicalKeySignature"
import { GraphicalNoteEvent } from "./GraphicalNoteEvent"
import { GraphicalRestEvent } from "./GraphicalRestEvent"
import { GraphicalTimeSignature } from "./GraphicalTimeSignature"

export class GraphicalMeasure {
  time?: GraphicalTimeSignature
  key?: GraphicalKeySignature
  clef?: GraphicalClef
  readonly measure: Measure
  events: (GraphicalNoteEvent | GraphicalRestEvent)[] = []
  beams: GraphicalBeam[] = []

  constructor(measure: Measure) {
    this.measure = measure
  }

  /**
   * Sets x of every element of the measure and of the global beats its events belong to.
   * Requires the global measure to be justified and to have its own x.
   */
  calculateXPositions(graphicalGlobalMeasure: GraphicalGlobalMeasure, settings: Settings) {
    let x = graphicalGlobalMeasure.x

    if (this.clef) {
      x += settings.unit * settings.clefMargin
      this.clef.setX(x)
      x += settings.unit * graphicalGlobalMeasure.clefRelativeWidth
    }

    if (this.key) {
      x += settings.unit * settings.keySignatureMargin
      this.key.setX(x)
      x += settings.unit * graphicalGlobalMeasure.keySignatureRelativeWidth
    }

    if (this.time) {
      x += settings.unit * settings.timeSignatureMargin
      this.time.setX(x)
      x += settings.unit * graphicalGlobalMeasure.timeSignatureRelativeWidth
    }

    x += settings.unit * settings.contentMargin

    for (const event of this.events) {
      const graphicalGlobalBeat = graphicalGlobalMeasure.globalBeatByBeat.get(event)!
      graphicalGlobalBeat.x = x + graphicalGlobalBeat.contentXInSpaces * settings.unit
      event.setX(graphicalGlobalBeat.x)
    }

    // the slant depends on x of the notes, and stave overflow depends on the stem lengths set here
    for (const beam of this.beams) {
      beam.calculateLayout(settings)
    }
  }

  getTopStaveOverflow(settings: Settings) {
    let maxY = 0
    if (this.clef) {
      maxY = this.clef.getTopStaveOverflow(settings)
    }
    if (this.key) {
      maxY = Math.max(maxY, this.key.getTopStaveOverflow(settings))
    }

    for (const beam of this.beams) {
      maxY = Math.max(maxY, beam.getTopStaveOverflow(settings))
    }

    return this.events.reduce(
      (max, event) => Math.max(max, event.getTopStaveOverflow(settings)),
      maxY,
    )
  }

  getBottomStaveOverflow(settings: Settings) {
    let minY = 0
    if (this.clef) {
      minY = this.clef.getBottomStaveOverflow(settings)
    }
    if (this.key) {
      minY = Math.max(minY, this.key.getBottomStaveOverflow(settings))
    }

    for (const beam of this.beams) {
      minY = Math.max(minY, beam.getBottomStaveOverflow(settings))
    }

    return this.events.reduce(
      (min, event) => Math.max(min, event.getBottomStaveOverflow(settings)),
      minY,
    )
  }

  renderStaveLines(renderer: IRenderer, x: number, y: number, settings: Settings, measureWidth: number) {
    renderer.setColor(settings.staveLineColor)
    const half = Math.floor(settings.numberOfStaffLines / 2)
    for (let index = -half; index <= half; index++) {
      renderer.drawRect(
        x,
        y + settings.midStave + settings.unit * index - settings.staffLineThickness / 2,
        measureWidth,
        settings.staffLineThickness,
      )
    }
    renderer.setColor(settings.mainColor)
  }
}
