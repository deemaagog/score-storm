import { vi } from "vitest"
import { IRenderer } from "../interfaces"
import { KeySignature } from "../model/KeySignature"
import { Score } from "../model/Score"
import { TimeSignature } from "../model/TimeSignature"
import { ScoreStorm } from "../ScoreStorm"

const createRenderer = (getWidth: () => number): IRenderer => ({
  isInitialized: false,
  getContainerWidth: getWidth,
  init: vi.fn(),
  createPage: vi.fn(),
  postRender: vi.fn(),
  clear: vi.fn(),
  destroy: vi.fn(),
  setColor: vi.fn(),
  getColor: () => "black",
  drawRect: vi.fn(),
  drawCircle: vi.fn(),
  drawPolygon: vi.fn(),
  drawGlyph: vi.fn(),
  renderInGroup: (_object, renderCallback) => renderCallback(),
})

// Mirrors the key-signature e2e fixture: a key change on most measures, including
// wide ones (up to seven accidentals) that are not at the start of a system.
const KEY_CHANGES: Record<number, number> = { 1: -1, 2: -2, 3: 0, 4: -4, 5: -5, 6: 7, 7: 4 }

describe("GraphicalScore line breaking with key signatures", () => {
  it("never makes a multi-measure row wider than the container", () => {
    const score = Score.createQuickScore({ numberOfMeasures: 9, timeSignature: new TimeSignature(4, 4) })
    for (const [index, fifths] of Object.entries(KEY_CHANGES)) {
      score.globalMeasures[Number(index)].key = new KeySignature(fifths)
    }

    let containerWidth = 0
    const scoreStorm = new ScoreStorm()
    scoreStorm.setScore(score)
    scoreStorm.setRenderer(createRenderer(() => containerWidth))

    const overflowing: string[] = []

    for (containerWidth = 400; containerWidth <= 1600; containerWidth += 7) {
      scoreStorm.render()

      for (const page of scoreStorm.getGraphicalScore()!.pages) {
        for (const row of page.rows) {
          if (row.globalMeasures.length < 2) {
            continue // a single measure may legitimately be wider than the container
          }
          const rowWidth = row.globalMeasures.reduce((sum, measure) => sum + measure.width, 0)
          if (rowWidth > containerWidth + 0.001) {
            const indexes = row.globalMeasures.map((measure) => measure.globalMeasure.index)
            overflowing.push(`container ${containerWidth}: measures [${indexes}] need ${rowWidth.toFixed(1)}`)
          }
        }
      }
    }

    expect(overflowing).toEqual([])
  })
})
