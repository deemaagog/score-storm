import { vi } from "vitest"
import { IRenderer } from "../interfaces"
import { Score } from "../model/Score"
import { TimeSignature } from "../model/TimeSignature"
import { ScoreStorm } from "../ScoreStorm"
import { FlowLayout } from "./FlowLayout"
import { ILayout } from "./ILayout"
import { PageLayout } from "./PageLayout"

const CONTAINER_WIDTH = 2100 // 10 px per mm on A4

const renderScore = (layout: ILayout, score: Score) => {
  const renderer: IRenderer = {
    isInitialized: false,
    getContainerWidth: () => CONTAINER_WIDTH,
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
  }
  const scoreStorm = new ScoreStorm()
  scoreStorm.setScore(score)
  scoreStorm.setLayout(layout)
  scoreStorm.setRenderer(renderer)
  scoreStorm.render()
  return {
    pages: scoreStorm.getGraphicalScore()!.pages,
    graphicalScore: scoreStorm.getGraphicalScore()!,
    settings: scoreStorm.settings,
  }
}

describe("PageLayout margins", () => {
  it("converts mm to px and keeps defaults for omitted sides", () => {
    const layout = new PageLayout({ margins: { top: 20, left: 10 } })

    expect(layout.getPageMargins(CONTAINER_WIDTH)).toEqual({ top: 200, right: 150, bottom: 150, left: 100 })
    expect(layout.getPageDimensions(CONTAINER_WIDTH)).toEqual({ width: 2100, height: 2970 })
  })

  it("keeps every system inside the margins", () => {
    const score = Score.createQuickScore({ numberOfMeasures: 400, timeSignature: new TimeSignature(4, 4) })
    const { pages, graphicalScore, settings } = renderScore(
      new PageLayout({ margins: { top: 20, right: 12, bottom: 25, left: 10 } }),
      score,
    )

    expect(pages.length).toBeGreaterThan(1)
    pages.forEach((page, pageIndex) => {
      const firstMeasure = graphicalScore.instruments[0].measures[page.rows[0].globalMeasures[0].globalMeasure.index]
      expect(page.rows[0].systemYPosition - firstMeasure.getTopStaveOverflow(settings)).toBeCloseTo(200)

      page.rows.forEach((row, rowIndex) => {
        const lastMeasure = row.globalMeasures[row.globalMeasures.length - 1]
        const isLastRow = pageIndex === pages.length - 1 && rowIndex === page.rows.length - 1

        expect(row.globalMeasures[0].x).toBeCloseTo(100)
        expect(row.systemYPosition + row.systemHeight).toBeLessThanOrEqual(2970 - 250)
        if (!isLastRow) {
          expect(lastMeasure.x + lastMeasure.width).toBeCloseTo(2100 - 120) // justified to the right margin
        }
      })
    })
  })

  it("keeps high and low note ink inside top and bottom margins", () => {
    const score = Score.createQuickScore({ numberOfMeasures: 400, timeSignature: new TimeSignature(4, 4) })
    for (const measure of score.instruments[0].measures) {
      measure.events[0].rest = undefined
      measure.events[0].notes = [{ pitch: { step: "C", octave: 7 } }]
      measure.events[1].rest = undefined
      measure.events[1].notes = [{ pitch: { step: "C", octave: 2 } }]
    }

    const { pages, graphicalScore, settings } = renderScore(
      new PageLayout({ margins: { top: 20, right: 12, bottom: 25, left: 10 } }),
      score,
    )

    expect(pages.length).toBeGreaterThan(1)
    for (const page of pages) {
      for (const row of page.rows) {
        let topOverflow = 0
        let bottomOverflow = 0
        for (const gm of row.globalMeasures) {
          const measure = graphicalScore.instruments[0].measures[gm.globalMeasure.index]
          topOverflow = Math.max(topOverflow, measure.getTopStaveOverflow(settings))
          bottomOverflow = Math.max(bottomOverflow, measure.getBottomStaveOverflow(settings))
        }
        expect(row.systemYPosition - topOverflow).toBeGreaterThanOrEqual(200 - 0.001)
        expect(row.systemYPosition + row.systemHeight + bottomOverflow).toBeLessThanOrEqual(2970 - 250 + 0.001)
      }
    }
  })

  it("converts the staff space from mm to px and applies it when rendering", () => {
    const layout = new PageLayout()
    expect(layout.getStaffSpace(CONTAINER_WIDTH)).toBeCloseTo(17.5) // 1.75 mm at 10 px per mm

    const { settings } = renderScore(layout, Score.createQuickScore({ numberOfMeasures: 2 }))
    expect(settings.unit).toBeCloseTo(17.5)
    expect(settings.fontSize).toBeCloseTo(70) // four staff spaces, as in SMuFL
  })

  it("keeps the staff size in mm when the container width changes", () => {
    const layout = new PageLayout({ staffSpace: 2 })
    expect(layout.getStaffSpace(2100)).toBeCloseTo(20)
    expect(layout.getStaffSpace(1050)).toBeCloseTo(10)
  })

  it("does not add margins in flow layout", () => {
    const score = Score.createQuickScore({ numberOfMeasures: 40, timeSignature: new TimeSignature(4, 4) })
    const { pages } = renderScore(new FlowLayout(), score)

    expect(pages[0].rows[0].globalMeasures[0].x).toBe(0)
  })
})
