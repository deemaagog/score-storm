import { Settings } from "../Settings"
import { GraphicalClef } from "./GraphicalClef"
import { GraphicalKeySignature } from "./GraphicalKeySignature"
import { GraphicalTimeSignature } from "./GraphicalTimeSignature"
import { GraphicalGlobalMeasure } from "./GraphicalGlobalMeasure"
import { GraphicalInstrument } from "./GraphicalInstrument"
import { Clef } from "../model/Clef"
import { KeySignature } from "../model/KeySignature"
import { TimeSignature } from "../model/TimeSignature"
import { PageMargins } from "../layouts"

// Minimum clear space (in staff spaces) kept between the ink of two adjacent staves or systems
// when overflow (ledger lines, stems, etc.) has to share the gap between them.
const MIN_CLEARANCE_IN_SPACES = 1

type VerticalMargins = Pick<PageMargins, "top" | "bottom">

export type InstrumentPosition = number

export class Row {
  globalMeasures!: GraphicalGlobalMeasure[]
  relativeInstrumentsPosition!: InstrumentPosition[]
  systemYPosition!: number
  systemHeight!: number // TODO: come up with a better name for this
}

export class Page {
  rows!: Row[]
  height!: number
}

/**
 * The main class for graphical representation of music score model.
 * Owns the full graphical tree — instruments, measures, events, global measures and global beats.
 * Built by RenderManager.buildGraphical() on each render call.
 */
export class GraphicalScore {
  pages!: Page[]
  instruments: GraphicalInstrument[] = []
  globalMeasures: GraphicalGlobalMeasure[] = []

  calculateLineBreaks(containerWidth: number, settings: Settings) {
    const rows: Pick<Row, "globalMeasures">[] = []
    // tracks current Clef/TimeSignature model objects per instrument — fresh graphical
    // instances are created for each row so every occurrence gets its own stable x, y position
    const instrumentsCurrentClefs: (Clef | undefined)[] = []
    let currentTimeSignature: TimeSignature | undefined
    let currentKeySignature: KeySignature | undefined

    let currentRowGlobalMeasures: GraphicalGlobalMeasure[] = []
    let currentRowWidth = 0

    for (let gm = 0; gm < this.globalMeasures.length; gm++) {
      const graphicalGlobalMeasure = this.globalMeasures[gm]
      if (graphicalGlobalMeasure.globalMeasure.time) {
        currentTimeSignature = graphicalGlobalMeasure.globalMeasure.time
      }
      if (graphicalGlobalMeasure.globalMeasure.key) {
        currentKeySignature = graphicalGlobalMeasure.globalMeasure.key
      }
      graphicalGlobalMeasure.calculateMinContentWidth(settings)

      let minWidthInSpaces = graphicalGlobalMeasure.minContentWidth + settings.contentMargin

      // Width the measure needs if it stays on the current row. Clef and time signature are only
      // drawn at the start of a system, but an explicit key change takes space mid-system, so it
      // has to count towards the fit check or the row ends up wider than the container.
      const explicitKey = graphicalGlobalMeasure.globalMeasure.key
      let midRowKeyWidth = 0
      if (explicitKey && explicitKey.fifths !== 0) {
        for (let i = 0; i < this.instruments.length; i++) {
          const measure = this.instruments[i].measures[gm].measure
          const clef = measure.clef ?? instrumentsCurrentClefs[i]
          if (clef) {
            midRowKeyWidth = Math.max(midRowKeyWidth, new GraphicalKeySignature(explicitKey, measure, clef).width)
          }
        }
      }
      const midRowWidthInSpaces =
        minWidthInSpaces + (midRowKeyWidth > 0 ? settings.keySignatureMargin + midRowKeyWidth : 0)

      if (
        currentRowGlobalMeasures.length > 0 &&
        currentRowWidth + midRowWidthInSpaces * settings.unit > containerWidth
      ) {
        rows.push({ globalMeasures: currentRowGlobalMeasures })
        currentRowWidth = 0
        currentRowGlobalMeasures = []
      }

      // calculate measure attributes relative positions TODO: move to GraphicalGlobalMeasure
      let timeSignatureRelativeWidth = 0,
        keySignatureRelativeWidth = 0,
        clefRelativeWidth = 0

      for (let i = 0; i < this.instruments.length; i++) {
        const graphicalMeasure = this.instruments[i].measures[gm]
        const measure = graphicalMeasure.measure

        if (measure.clef) {
          instrumentsCurrentClefs[i] = measure.clef
        }

        const isFirstInRow = !currentRowGlobalMeasures.length

        // first row — create a fresh GraphicalTimeSignature per instrument so each stave
        // gets its own stable x, y position and ID for hover/selection
        if (isFirstInRow && gm === 0) {
          const graphicalTime = new GraphicalTimeSignature(currentTimeSignature!, measure)
          graphicalMeasure.time = graphicalTime
          if (graphicalTime.width > timeSignatureRelativeWidth) {
            timeSignatureRelativeWidth = graphicalTime.width
          }
        }

        if (isFirstInRow) {
          if (instrumentsCurrentClefs[i]) {
            const graphicalClef = new GraphicalClef(instrumentsCurrentClefs[i]!, measure)
            graphicalMeasure.clef = graphicalClef
            if (graphicalClef.width > clefRelativeWidth) {
              clefRelativeWidth = graphicalClef.width
            }
          }
        } else {
          graphicalMeasure.clef = undefined // TODO: assign null instead of undefined???
        }

        // Courtesy key on every system, plus an explicit key change mid-system
        const keyForThisMeasure = isFirstInRow
          ? currentKeySignature
          : graphicalGlobalMeasure.globalMeasure.key

        if (keyForThisMeasure && keyForThisMeasure.fifths !== 0 && instrumentsCurrentClefs[i]) {
          const graphicalKey = new GraphicalKeySignature(
            keyForThisMeasure,
            measure,
            instrumentsCurrentClefs[i]!,
          )
          graphicalMeasure.key = graphicalKey
          if (graphicalKey.width > keySignatureRelativeWidth) {
            keySignatureRelativeWidth = graphicalKey.width
          }
        } else {
          graphicalMeasure.key = undefined
        }
      }

      graphicalGlobalMeasure.timeSignatureRelativeWidth = timeSignatureRelativeWidth
      graphicalGlobalMeasure.keySignatureRelativeWidth = keySignatureRelativeWidth
      graphicalGlobalMeasure.clefRelativeWidth = clefRelativeWidth

      if (clefRelativeWidth > 0) {
        minWidthInSpaces += settings.clefMargin + clefRelativeWidth
      }
      if (keySignatureRelativeWidth > 0) {
        minWidthInSpaces += settings.keySignatureMargin + keySignatureRelativeWidth
      }
      if (timeSignatureRelativeWidth > 0) {
        minWidthInSpaces += settings.timeSignatureMargin + timeSignatureRelativeWidth
      }

      graphicalGlobalMeasure.width = minWidthInSpaces * settings.unit

      currentRowWidth += graphicalGlobalMeasure.width
      currentRowGlobalMeasures.push(graphicalGlobalMeasure)
    }

    if (currentRowGlobalMeasures.length) {
      rows.push({ globalMeasures: currentRowGlobalMeasures })
    }

    // #2a: stretch every row except the last to fill containerWidth
    for (let r = 0; r < rows.length; r++) {
      const rowMeasures = rows[r].globalMeasures
      if (r < rows.length - 1) {
        this.stretchRowToWidth(rowMeasures, containerWidth, settings)
      } else {
        for (const measure of rowMeasures) {
          measure.justifyContent(settings)
        }
      }
    }

    return rows
  }

  private stretchRowToWidth(
    rowMeasures: GraphicalGlobalMeasure[],
    targetWidth: number,
    settings: Settings,
  ) {
    const minWidths = rowMeasures.map((measure) => measure.width)
    const minTotal = minWidths.reduce((sum, width) => sum + width, 0)
    const extra = targetWidth - minTotal

    if (extra <= 0 || minTotal <= 0) {
      for (const measure of rowMeasures) {
        measure.justifyContent(settings)
      }
      return
    }

    let assignedExtra = 0
    for (let i = 0; i < rowMeasures.length; i++) {
      if (i === rowMeasures.length - 1) {
        rowMeasures[i].width = minWidths[i] + (extra - assignedExtra)
      } else {
        const share = extra * (minWidths[i] / minTotal)
        rowMeasures[i].width = minWidths[i] + share
        assignedExtra += share
      }
      rowMeasures[i].justifyContent(settings)
    }
  }

  /**
   * Sets x of the measures and of everything inside them. Must run after line breaking (measure widths and
   * justification are final) and before page breaking, so that vertical layout can rely on x positions.
   */
  calculateXPositions(rows: Pick<Row, "globalMeasures">[], settings: Settings, startX: number = 0) {
    for (const row of rows) {
      let x = startX
      for (const graphicalGlobalMeasure of row.globalMeasures) {
        graphicalGlobalMeasure.x = x
        for (const instrument of this.instruments) {
          const graphicalMeasure = instrument.measures[graphicalGlobalMeasure.globalMeasure.index]
          graphicalMeasure.calculateXPositions(graphicalGlobalMeasure, settings)
        }
        x += graphicalGlobalMeasure.width
      }
    }
  }

  /**
   * Margins are measured to the ink: overflow (ledger lines, stems, etc.) stays inside the margins.
   */
  calculatePageBreaks(
    rows: Pick<Row, "globalMeasures">[],
    settings: Settings,
    pageHeight: number,
    margins: VerticalMargins = { top: 0, bottom: 0 },
  ) {
    this.pages = []
    let currentPage: Page = { height: 0, rows: [] }
    let previousStaveBottom = 0
    let previousBottomOverflow = 0

    for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
      const row = rows[rowIndex]

      // Calculate system layout for this row
      const { systemHeight, instrumentPositions, topOverflow, bottomOverflow } = this.calculateRowLayout(row, settings)

      let systemYPosition = this.calculateSystemYPosition(
        currentPage,
        previousStaveBottom,
        previousBottomOverflow,
        topOverflow,
        settings,
        margins.top,
      )
      let potentialPageHeight = systemYPosition + systemHeight + bottomOverflow + margins.bottom

      // Handle page break if needed. A system that does not fit on an empty page will not fit on the next one
      // either, so it stays and overflows instead of leaving a blank page behind
      if (!this.isFirstRowOnPage(currentPage) && this.shouldBreakPage(potentialPageHeight, pageHeight)) {
        this.finalizePage(currentPage, pageHeight)

        // Start new page
        currentPage = { height: 0, rows: [] }
        previousStaveBottom = 0
        previousBottomOverflow = 0

        // Recalculate position for the first row of the new page
        systemYPosition = this.calculateSystemYPosition(
          currentPage,
          previousStaveBottom,
          previousBottomOverflow,
          topOverflow,
          settings,
          margins.top,
        )
        potentialPageHeight = systemYPosition + systemHeight + bottomOverflow + margins.bottom
      }

      // Add row to current page
      const completedRow: Row = {
        ...row,
        relativeInstrumentsPosition: instrumentPositions,
        systemHeight,
        systemYPosition,
      }
      currentPage.rows.push(completedRow)

      // Update page height and prepare for next row
      currentPage.height = potentialPageHeight
      previousStaveBottom = systemYPosition + systemHeight
      previousBottomOverflow = bottomOverflow
    }

    this.finalizePage(currentPage, pageHeight)
  }

  /**
   * Y position of a system on the page. The first system on a page starts at the top margin plus its own
   * top overflow; every other system starts a gap below the previous stave, widened if the overflow would collide.
   */
  private calculateSystemYPosition(
    page: Page,
    previousStaveBottom: number,
    previousBottomOverflow: number,
    topOverflow: number,
    settings: Settings,
    marginTop: number,
  ): number {
    if (this.isFirstRowOnPage(page)) {
      return marginTop + topOverflow
    }

    const defaultRowGap = settings.unit * settings.spaceBetweenStaveRows
    return previousStaveBottom + this.calculateGap(previousBottomOverflow, topOverflow, defaultRowGap, settings)
  }

  /**
   * Gap between two adjacent staves (or systems). Keeps the default gap when the overflow of the upper
   * one plus the overflow of the lower one fits into it, otherwise widens it to keep the ink apart.
   */
  private calculateGap(
    upperBottomOverflow: number,
    lowerTopOverflow: number,
    defaultGap: number,
    settings: Settings,
  ): number {
    const overflow = upperBottomOverflow + lowerTopOverflow
    if (overflow <= 0) {
      return defaultGap
    }
    return Math.max(defaultGap, overflow + settings.unit * MIN_CLEARANCE_IN_SPACES)
  }

  /**
   * Calculates the complete layout information for a row including system height,
   * instrument positions, and overflow values
   */
  private calculateRowLayout(row: Pick<Row, "globalMeasures">, settings: Settings) {
    const instrumentHeight = settings.barlineHeight
    const defaultInstrumentGap = settings.unit * settings.spaceBetweenInstrumentsRows

    // Overflow of each instrument's staff within this row
    const instrumentTopOverflows: number[] = []
    const instrumentBottomOverflows: number[] = []
    for (let instrumentIndex = 0; instrumentIndex < this.instruments.length; instrumentIndex++) {
      let topOverflow = 0
      let bottomOverflow = 0
      for (const graphicalGlobalMeasure of row.globalMeasures) {
        const graphicalMeasure = this.instruments[instrumentIndex].measures[graphicalGlobalMeasure.globalMeasure.index]
        topOverflow = Math.max(topOverflow, graphicalMeasure.getTopStaveOverflow(settings))
        bottomOverflow = Math.max(bottomOverflow, graphicalMeasure.getBottomStaveOverflow(settings))
      }
      instrumentTopOverflows.push(topOverflow)
      instrumentBottomOverflows.push(bottomOverflow)
    }

    // Place instruments top to bottom. The gap above each instrument widens when the overflow
    // of the instrument above and of this instrument would collide.
    const instrumentPositions: InstrumentPosition[] = []
    let currentInstrumentPosition = 0
    for (let instrumentIndex = 0; instrumentIndex < this.instruments.length; instrumentIndex++) {
      if (instrumentIndex > 0) {
        const gap = this.calculateGap(
          instrumentBottomOverflows[instrumentIndex - 1],
          instrumentTopOverflows[instrumentIndex],
          defaultInstrumentGap,
          settings,
        )
        currentInstrumentPosition += instrumentHeight + gap
      }
      instrumentPositions.push(currentInstrumentPosition)
    }

    const systemHeight =
      instrumentPositions.length > 0 ? instrumentPositions[instrumentPositions.length - 1] + instrumentHeight : 0

    // Overflow that sticks out above the system's top edge or below its bottom edge
    let topOverflow = 0
    let bottomOverflow = 0
    for (let instrumentIndex = 0; instrumentIndex < instrumentPositions.length; instrumentIndex++) {
      const instrumentTop = instrumentPositions[instrumentIndex]
      const distanceToSystemBottom = systemHeight - (instrumentTop + instrumentHeight)

      topOverflow = Math.max(topOverflow, instrumentTopOverflows[instrumentIndex] - instrumentTop)
      bottomOverflow = Math.max(bottomOverflow, instrumentBottomOverflows[instrumentIndex] - distanceToSystemBottom)
    }

    return { systemHeight, instrumentPositions, topOverflow, bottomOverflow }
  }

  /**
   * Determines if we need to break to a new page
   */
  private shouldBreakPage(requiredHeight: number, maxPageHeight: number): boolean {
    return maxPageHeight !== Infinity && requiredHeight > maxPageHeight
  }

  /**
   * Checks if this would be the first row on the current page
   */
  private isFirstRowOnPage(page: Page): boolean {
    return page.rows.length === 0
  }

  /**
   * Finalizes a page by setting its final height and adding it to the pages array
   */
  private finalizePage(page: Page, pageHeight: number): void {
    if (pageHeight === Infinity) {
      page.height = Math.ceil(page.height)
    } else {
      page.height = pageHeight
    }
    this.pages.push(page)
  }
}
