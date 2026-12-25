import { GraphicalScore, Row } from "./GraphicalScore"
import { GraphicalInstrument } from "./GraphicalInstrument"
import { Settings } from "../Settings"

const mockSettings = {
  barlineHeight: 5,
  unit: 1,
  spaceBetweenStaveRows: 10,
  spaceBetweenInstrumentsRows: 5,
} as Settings

/**
 * Builds a GraphicalScore with mock instruments and globalMeasures suitable for
 * calculatePageBreaks tests. GraphicalMeasure overflows are driven by the
 * topOverflow / bottomOverflow parameters.
 */
const buildGraphicalScore = (
  numberOfMeasures: number,
  numberOfInstruments: number,
  topOverflow: number = 0,
  bottomOverflow: number = 0,
) => {
  const gs = new GraphicalScore()

  // mock GraphicalGlobalMeasure objects — only globalMeasure.index is needed
  const globalMeasures = Array.from({ length: numberOfMeasures }, (_, i) => ({
    globalMeasure: { index: i },
  }))
  gs.globalMeasures = globalMeasures as any

  // mock GraphicalInstrument → GraphicalMeasure objects with overflow stubs
  for (let i = 0; i < numberOfInstruments; i++) {
    const instrument = new GraphicalInstrument()
    instrument.measures = Array.from({ length: numberOfMeasures }, () => ({
      getTopStaveOverflow: vi.fn(() => topOverflow),
      getBottomStaveOverflow: vi.fn(() => bottomOverflow),
      events: [],
    })) as any
    gs.instruments.push(instrument)
  }

  return { gs, globalMeasures }
}

const globalMeasuresToRows = (globalMeasures: any[]) => {
  const rows: Pick<Row, "globalMeasures">[] = []
  for (let i = 0; i < globalMeasures.length; i += 2) {
    rows.push({ globalMeasures: globalMeasures.slice(i, i + 2) })
  }
  return rows
}

describe("GraphicalScore.calculatePageBreaks", () => {
  describe("Infinite page height (aka Flow Layout)", () => {
    it(`should calculate instruments position and system height for
     2 measures, 
     one instrument, 
     no top overflow, 
     no bottom overflow`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(2, 1)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, Infinity)
      expect(gs.pages.length).toBe(1)
      expect(gs.pages[0].rows.length).toBe(1)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(5)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(0)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0])

      expect(gs.pages[0].height).toEqual(5)
    })

    it(`should calculate instruments position and system height for
    2 measures,
    one instrument,
    top overflow = 2,
    bottom overflow = 1`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(2, 1, 2, 1)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, Infinity)
      expect(gs.pages.length).toBe(1)
      expect(gs.pages[0].rows.length).toBe(1)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(5)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(2)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0])
      expect(gs.pages[0].height).toEqual(8)
    })

    it(`should calculate instruments position and system height for
     5 measures,
     one instrument,
     no top overflow,
     no bottom overflow`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(5, 1)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, Infinity)
      expect(gs.pages.length).toBe(1)
      expect(gs.pages[0].rows.length).toBe(3)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(5)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(0)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0])
      expect(gs.pages[0].rows[1].systemHeight).toEqual(5)
      expect(gs.pages[0].rows[1].systemYPosition).toEqual(15)
      expect(gs.pages[0].rows[1].relativeInstrumentsPosition).toEqual([0])
      expect(gs.pages[0].rows[2].systemHeight).toEqual(5)
      expect(gs.pages[0].rows[2].systemYPosition).toEqual(30)
      expect(gs.pages[0].rows[2].relativeInstrumentsPosition).toEqual([0])
      expect(gs.pages[0].height).toEqual(35)
    })

    it(`should calculate instruments position and system height for
    5 measures,
    one instrument,
    top overflow = 2,
    bottom overflow = 1`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(5, 1, 2, 1)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, Infinity)
      expect(gs.pages.length).toBe(1)
      expect(gs.pages[0].rows.length).toBe(3)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(2)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(5)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0])
      expect(gs.pages[0].rows[1].systemYPosition).toEqual(17)
      expect(gs.pages[0].rows[1].systemHeight).toEqual(5)
      expect(gs.pages[0].rows[1].relativeInstrumentsPosition).toEqual([0])
      expect(gs.pages[0].rows[2].systemYPosition).toEqual(32)
      expect(gs.pages[0].rows[2].systemHeight).toEqual(5)
      expect(gs.pages[0].rows[2].relativeInstrumentsPosition).toEqual([0])
      expect(gs.pages[0].height).toEqual(38)
    })

    it(`should calculate instruments position and system height for
    1 measure,
    2 instruments,
    no top overflow,
    no bottom overflow`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(1, 2)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, Infinity)
      expect(gs.pages).toBeDefined()
      expect(gs.pages.length).toBe(1)
      expect(gs.pages[0].rows.length).toBe(1)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(0)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].height).toEqual(15)
    })

    it(`should calculate instruments position and system height for
    5 measures,
    2 instruments,
    no top overflow,
    no bottom overflow`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(5, 2)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, Infinity)
      expect(gs.pages).toBeDefined()
      expect(gs.pages.length).toBe(1)
      expect(gs.pages[0].rows.length).toBe(3)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(0)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].rows[1].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[1].systemYPosition).toEqual(25)
      expect(gs.pages[0].rows[1].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].rows[2].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[2].systemYPosition).toEqual(50)
      expect(gs.pages[0].rows[2].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].height).toEqual(65)
    })

    it(`should calculate instruments position and system height for
    5 measures,
    2 instruments,
    top overflow = 2,
    bottom overflow = 1`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(5, 2, 2, 1)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, Infinity)
      expect(gs.pages).toBeDefined()
      expect(gs.pages.length).toBe(1)
      expect(gs.pages[0].rows.length).toBe(3)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(2)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].rows[1].systemYPosition).toEqual(27)
      expect(gs.pages[0].rows[1].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[1].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].rows[2].systemYPosition).toEqual(52)
      expect(gs.pages[0].rows[2].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[2].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].height).toEqual(68)
    })
  })

  describe("Fixed Page Height (aka Page Layout)", () => {
    it(`should calculate instruments position and system height for
     2 measures, 
     one instrument, 
     no top overflow, 
     no bottom overflow`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(2, 1)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, 25)
      expect(gs.pages.length).toBe(1)
      expect(gs.pages[0].rows.length).toBe(1)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(5)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(0)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0])
      expect(gs.pages[0].height).toEqual(25)
    })

    it(`should calculate instruments position and system height for
    2 measures,
    one instrument,
    top overflow = 2,
    bottom overflow = 1`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(2, 1, 2, 1)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, 25)
      expect(gs.pages.length).toBe(1)
      expect(gs.pages[0].rows.length).toBe(1)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(2)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(5)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0])
      expect(gs.pages[0].height).toEqual(25)
    })

    it(`should calculate instruments position and system height for
     5 measures,
     one instrument,
     no top overflow,
     no bottom overflow`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(5, 1)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, 25)
      expect(gs.pages.length).toBe(2)

      expect(gs.pages[0].rows.length).toBe(2)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(0)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(5)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0])
      expect(gs.pages[0].rows[1].systemYPosition).toEqual(15)
      expect(gs.pages[0].rows[1].systemHeight).toEqual(5)
      expect(gs.pages[0].rows[1].relativeInstrumentsPosition).toEqual([0])
      expect(gs.pages[0].height).toEqual(25)

      expect(gs.pages[1].rows.length).toBe(1)
      expect(gs.pages[1].rows[0].systemYPosition).toEqual(0)
      expect(gs.pages[1].rows[0].systemHeight).toEqual(5)
      expect(gs.pages[1].rows[0].relativeInstrumentsPosition).toEqual([0])
      expect(gs.pages[0].height).toEqual(25)
    })

    it(`should calculate instruments position and system height for
    5 measures,
    one instrument,
    top overflow = 2,
    bottom overflow = 1`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(5, 1, 2, 1)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, 25)
      expect(gs.pages.length).toBe(2)

      expect(gs.pages[0].rows.length).toBe(2)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(5)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(2)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0])
      expect(gs.pages[0].rows[1].systemHeight).toEqual(5)
      expect(gs.pages[0].rows[1].systemYPosition).toEqual(17)
      expect(gs.pages[0].rows[1].relativeInstrumentsPosition).toEqual([0])
      expect(gs.pages[0].height).toEqual(25)

      expect(gs.pages[1].rows.length).toBe(1)
      expect(gs.pages[1].rows[0].systemHeight).toEqual(5)
      expect(gs.pages[1].rows[0].systemYPosition).toEqual(2)
      expect(gs.pages[1].rows[0].relativeInstrumentsPosition).toEqual([0])
      expect(gs.pages[0].height).toEqual(25)
    })

    it(`should calculate instruments position and system height for
    1 measure,
    2 instruments,
    no top overflow,
    no bottom overflow`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(1, 2)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, 25)
      expect(gs.pages).toBeDefined()
      expect(gs.pages.length).toBe(1)
      expect(gs.pages[0].rows.length).toBe(1)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(0)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].height).toEqual(25)
    })

    it(`should calculate instruments position and system height for
    5 measures,
    2 instruments,
    no top overflow,
    no bottom overflow`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(5, 2)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, 40)
      expect(gs.pages).toBeDefined()
      expect(gs.pages.length).toBe(2)

      expect(gs.pages[0].rows.length).toBe(2)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(0)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].rows[1].systemYPosition).toEqual(25)
      expect(gs.pages[0].rows[1].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[1].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].height).toEqual(40)

      expect(gs.pages[1].rows.length).toBe(1)
      expect(gs.pages[1].rows[0].systemYPosition).toEqual(0)
      expect(gs.pages[1].rows[0].systemHeight).toEqual(15)
      expect(gs.pages[1].rows[0].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[1].height).toEqual(40)
    })

    it(`should calculate instruments position and system height for
    5 measures,
    2 instruments,
    top overflow = 2,
    bottom overflow = 1`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(5, 2, 2, 1)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, 40)
      expect(gs.pages).toBeDefined()
      expect(gs.pages.length).toBe(3)

      expect(gs.pages[0].rows.length).toBe(1)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(2)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].height).toEqual(40)

      expect(gs.pages[1].rows.length).toBe(1)
      expect(gs.pages[1].rows[0].systemYPosition).toEqual(2)
      expect(gs.pages[1].rows[0].systemHeight).toEqual(15)
      expect(gs.pages[1].rows[0].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[1].height).toEqual(40)

      expect(gs.pages[2].rows.length).toBe(1)
      expect(gs.pages[2].rows[0].systemYPosition).toEqual(2)
      expect(gs.pages[2].rows[0].systemHeight).toEqual(15)
      expect(gs.pages[2].rows[0].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[2].height).toEqual(40)
    })

    it(`should calculate instruments position and system height for
        10 measures,
        2 instruments,
        top overflow = 0,
        bottom overflow = 0`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(10, 2, 0, 0)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, 40)
      expect(gs.pages).toBeDefined()
      expect(gs.pages.length).toBe(3)

      expect(gs.pages[0].rows.length).toBe(2)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(0)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].rows[1].systemYPosition).toEqual(25)
      expect(gs.pages[0].rows[1].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[1].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].height).toEqual(40)

      expect(gs.pages[1].rows.length).toBe(2)
      expect(gs.pages[1].rows[0].systemYPosition).toEqual(0)
      expect(gs.pages[1].rows[0].systemHeight).toEqual(15)
      expect(gs.pages[1].rows[0].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[1].rows[1].systemYPosition).toEqual(25)
      expect(gs.pages[1].rows[1].systemHeight).toEqual(15)
      expect(gs.pages[1].rows[1].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[1].height).toEqual(40)

      expect(gs.pages[2].rows.length).toBe(1)
      expect(gs.pages[2].rows[0].systemYPosition).toEqual(0)
      expect(gs.pages[2].rows[0].systemHeight).toEqual(15)
      expect(gs.pages[2].rows[0].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[2].height).toEqual(40)
    })

    it(`should calculate instruments position and system height for
      12 measures,
      2 instruments,
      top overflow = 2,
      bottom overflow = 1`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(12, 2, 2, 1)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, 70)
      expect(gs.pages).toBeDefined()
      expect(gs.pages.length).toBe(2)

      expect(gs.pages[0].rows.length).toBe(3)
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(2)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].rows[1].systemYPosition).toEqual(27)
      expect(gs.pages[0].rows[1].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[1].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].rows[2].systemYPosition).toEqual(52)
      expect(gs.pages[0].rows[2].systemHeight).toEqual(15)
      expect(gs.pages[0].rows[2].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].height).toEqual(70)

      expect(gs.pages[1].rows.length).toBe(3)
      expect(gs.pages[1].rows[0].systemYPosition).toEqual(2)
      expect(gs.pages[1].rows[0].systemHeight).toEqual(15)
      expect(gs.pages[1].rows[0].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[1].rows[1].systemYPosition).toEqual(27)
      expect(gs.pages[1].rows[1].systemHeight).toEqual(15)
      expect(gs.pages[1].rows[1].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[1].rows[2].systemYPosition).toEqual(52)
      expect(gs.pages[1].rows[2].systemHeight).toEqual(15)
      expect(gs.pages[1].rows[2].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[1].height).toEqual(70)
    })

    it(`should not leave a blank page before a system taller than the page`, () => {
      // rows: [measures 0-1], [measures 2-3]; system height 15 > page height 10
      const { gs, globalMeasures } = buildGraphicalScore(4, 2)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, 10)

      expect(gs.pages.map((page) => page.rows.length)).toEqual([1, 1])
    })
  })

  describe("Overflow collisions between staves and systems", () => {
    // Overrides overflow of a single instrument, so instruments can differ within one row
    const setInstrumentOverflow = (gs: GraphicalScore, instrumentIndex: number, top: number, bottom: number) => {
      for (const measure of gs.instruments[instrumentIndex].measures as any[]) {
        measure.getTopStaveOverflow = vi.fn(() => top)
        measure.getBottomStaveOverflow = vi.fn(() => bottom)
      }
    }

    it(`should widen the gap between instruments when the top overflow of the lower instrument
    does not fit into the default gap`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(1, 2)
      setInstrumentOverflow(gs, 1, 8, 0)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, Infinity)

      // top overflow 8 + 1 clearance = 9 > default gap 5
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0, 14])
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(0)
      expect(gs.pages[0].rows[0].systemHeight).toEqual(19)
      expect(gs.pages[0].height).toEqual(19)
    })

    it(`should widen the gap between instruments when the bottom overflow of the upper instrument
    does not fit into the default gap`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(1, 2)
      setInstrumentOverflow(gs, 0, 0, 6)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, Infinity)

      // bottom overflow 6 + 1 clearance = 7 > default gap 5
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0, 12])
      expect(gs.pages[0].rows[0].systemHeight).toEqual(17)
    })

    it(`should keep the default gap between instruments when overflow fits into it`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(1, 2)
      setInstrumentOverflow(gs, 0, 0, 3)
      setInstrumentOverflow(gs, 1, 1, 0)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, Infinity)

      // 3 + 1 + 1 clearance = 5 <= default gap 5
      expect(gs.pages[0].rows[0].relativeInstrumentsPosition).toEqual([0, 10])
      expect(gs.pages[0].rows[0].systemHeight).toEqual(15)
    })

    it(`should push the next system down when the bottom overflow of the previous system
    and the top overflow of the next one do not fit into the default row gap`, () => {
      // rows: [measures 0-1], [measures 2-3]
      const { gs, globalMeasures } = buildGraphicalScore(4, 1, 4, 7)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, Infinity)

      // 7 + 4 + 1 clearance = 12 > default row gap 10
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(4)
      expect(gs.pages[0].rows[1].systemYPosition).toEqual(21)
      expect(gs.pages[0].height).toEqual(33)
    })

    it(`should move a system to the next page when the widened gap no longer fits`, () => {
      const { gs, globalMeasures } = buildGraphicalScore(4, 1, 4, 7)
      const rows = globalMeasuresToRows(globalMeasures)

      gs.calculatePageBreaks(rows, mockSettings, 30)

      expect(gs.pages.length).toBe(2)
      expect(gs.pages[0].rows.length).toBe(1)
      expect(gs.pages[0].height).toEqual(30)
      expect(gs.pages[1].rows.length).toBe(1)
      expect(gs.pages[1].rows[0].systemYPosition).toEqual(4)
      expect(gs.pages[1].height).toEqual(30)
    })

    it(`should account for the top overflow of a non-first system`, () => {
      // rows: [measures 0-1], [measures 2-3]; only the second system has top overflow
      const { gs, globalMeasures } = buildGraphicalScore(4, 1)
      const rows = globalMeasuresToRows(globalMeasures)
      for (const measure of gs.instruments[0].measures.slice(2) as any[]) {
        measure.getTopStaveOverflow = vi.fn(() => 10)
      }

      gs.calculatePageBreaks(rows, mockSettings, Infinity)

      // previous bottom overflow 0 + top overflow 10 + clearance 1 = 11 > default gap 10
      // previous stave bottom 5 + gap 11 = 16
      expect(gs.pages[0].rows[0].systemYPosition).toEqual(0)
      expect(gs.pages[0].rows[1].systemYPosition).toEqual(16)
    })
  })
})
