import { vi } from "vitest"
import { GraphicalNoteEvent } from "./GraphicalNoteEvent"
import { Flag8thDown, Flag8thUp, Flag16thUp, Flag64thDown } from "./glyphs/flag"
import { Settings } from "../Settings"
import { IRenderer } from "../interfaces"
import { getTextFromUnicode } from "../utils"
import { Beat, StemDirection } from "../model/Beat"
import { Clef } from "../model/Clef"
import { Instrument } from "../model/Instrument"
import { Measure } from "../model/Measure"

const settings = new Settings()
const unit = settings.unit
const midStave = settings.midStave

const STEM_THICKNESS = 0.12
const STEM_HEIGHT_CUT = 0.17

// treble clef: B4 is the middle line, vertical shift is positive below it (in stave spaces)
const createNote = (step: string, octave: number, base: string = "quarter", stemDirection?: StemDirection) => {
  const instrument = new Instrument({ name: "", shortName: "" })
  const measure = new Measure()
  measure.clef = new Clef("G", -2)
  measure.instrument = instrument
  instrument.measures = [measure]

  const beat = new Beat({ duration: { base }, notes: [{ pitch: { step, octave } }], stemDirection }, measure)
  return new GraphicalNoteEvent(beat)
}

const createMockRenderer = () =>
  ({
    getColor: vi.fn(() => "black"),
    setColor: vi.fn(),
    drawRect: vi.fn(),
    drawGlyph: vi.fn(),
    drawCircle: vi.fn(),
  }) as unknown as IRenderer & {
    drawRect: ReturnType<typeof vi.fn>
    drawGlyph: ReturnType<typeof vi.fn>
  }

describe("GraphicalNoteEvent stems", () => {
  describe("direction", () => {
    it.each([
      ["E", 3, "up"],
      ["E", 4, "up"], // bottom line
      ["A", 4, "up"], // just below the middle line
      ["B", 4, "down"], // middle line
      ["C", 5, "down"],
      ["F", 5, "down"], // top line
      ["F", 7, "down"],
    ])("%s%i gets stem %s", (step, octave, direction) => {
      expect(createNote(step, octave).stemDirection).toBe(direction)
    })
  })

  describe("forced direction", () => {
    it.each([
      ["E", 3, "down"], // would be up automatically
      ["F", 7, "up"], // would be down automatically
      ["B", 4, "up"], // middle line
      ["C", 5, "up"],
    ] as const)("%s%i keeps the forced stem %s", (step, octave, direction) => {
      expect(createNote(step, octave, "quarter", direction).stemDirection).toBe(direction)
    })

    it("keeps the automatic direction when it is forced to the same value", () => {
      expect(createNote("E", 3, "quarter", "up").stemDirection).toBe("up")
      expect(createNote("F", 7, "quarter", "down").stemDirection).toBe("down")
    })

    it("uses the flag matching the forced direction", () => {
      expect(createNote("C", 5, "eighth", "up").flagGlyph).toBe(Flag8thUp)
      expect(createNote("A", 4, "eighth", "down").flagGlyph).toBe(Flag8thDown)
    })

    it("keeps the standard stem length when the stem points away from the middle line", () => {
      expect(createNote("F", 7, "quarter", "up").stemLength).toBe(3.5)
      expect(createNote("E", 3, "quarter", "down").stemLength).toBe(3.5)
    })

    it("still reaches the middle line when the stem forced towards it", () => {
      expect(createNote("F", 7, "quarter", "down").stemLength).toBe(9)
      expect(createNote("E", 3, "quarter", "up").stemLength).toBe(5.5)
    })

    it("accounts for the forced stem in the stave overflow", () => {
      // F7 with a stem up: the stem goes 3.5 spaces above the notehead, away from the staff
      const note = createNote("F", 7, "quarter", "up")
      expect(note.getTopStaveOverflow(settings)).toBeCloseTo(3.5 * unit + 9 * unit - midStave, 5)

      // E3 with a stem down: the stem goes 3.5 spaces below the notehead, away from the staff
      const lowNote = createNote("E", 3, "quarter", "down")
      expect(lowNote.getBottomStaveOverflow(settings)).toBeCloseTo(5.5 * unit + 3.5 * unit - midStave, 5)
    })
  })

  describe("length", () => {
    it.each([
      ["B", 4, 3.5], // middle line
      ["G", 4, 3.5],
      ["C", 5, 3.5],
      ["E", 3, 5.5], // far below the staff: reaches the middle line
      ["F", 7, 9], // far above the staff: reaches the middle line
      ["D", 7, 8],
    ])("%s%i has stem length %d", (step, octave, length) => {
      expect(createNote(step, octave).stemLength).toBe(length)
    })
  })

  describe("flags", () => {
    it("uses an up flag for stem-up notes", () => {
      expect(createNote("A", 4, "eighth").flagGlyph).toBe(Flag8thUp)
      expect(createNote("A", 4, "16th").flagGlyph).toBe(Flag16thUp)
    })

    it("uses a down flag for stem-down notes", () => {
      expect(createNote("C", 5, "eighth").flagGlyph).toBe(Flag8thDown)
      expect(createNote("C", 5, "64th").flagGlyph).toBe(Flag64thDown)
    })

    it("has no flag for quarter, half and whole notes", () => {
      expect(createNote("C", 5, "quarter").flagGlyph).toBeUndefined()
      expect(createNote("C", 5, "half").flagGlyph).toBeUndefined()
      expect(createNote("C", 5, "whole").flagGlyph).toBeUndefined()
    })
  })

  describe("horizontal extent", () => {
    it("is the notehead width without a flag", () => {
      expect(createNote("C", 5).getBeatOffsetRight()).toBeCloseTo(1.18, 5)
    })

    it("includes the flag to the right of the stem for stem-up notes", () => {
      // notehead width - stem thickness + flag width
      expect(createNote("A", 4, "eighth").getBeatOffsetRight()).toBeCloseTo(1.18 - STEM_THICKNESS + 1.056, 5)
    })

    it("only extends to the flag width for stem-down notes", () => {
      expect(createNote("C", 5, "eighth").getBeatOffsetRight()).toBeCloseTo(1.224, 5)
    })
  })

  describe("stave overflow", () => {
    it("stem-up note low below the staff does not stick out above the staff", () => {
      const note = createNote("E", 3)
      // the notehead is 5.5 spaces below the middle line, its bottom edge sticks out of the staff
      expect(note.getBottomStaveOverflow(settings)).toBeCloseTo(0.5 * unit + 5.5 * unit - midStave, 5)
      // the stem ends exactly at the middle line
      expect(note.getTopStaveOverflow(settings)).toBe(0)
    })

    it("stem-down note high above the staff does not stick out below the staff", () => {
      const note = createNote("F", 7)
      // the notehead is 9 spaces above the middle line, its top edge sticks out of the staff
      expect(note.getTopStaveOverflow(settings)).toBeCloseTo(0.5 * unit + 9 * unit - midStave, 5)
      // the stem ends exactly at the middle line
      expect(note.getBottomStaveOverflow(settings)).toBe(0)
    })

    it("stem-down note on the middle line sticks out below the staff", () => {
      const note = createNote("B", 4)
      expect(note.getTopStaveOverflow(settings)).toBe(0)
      expect(note.getBottomStaveOverflow(settings)).toBeCloseTo(3.5 * unit - midStave, 5)
    })

    it("stem-up note in the staff sticks out above the staff", () => {
      const note = createNote("G", 4) // second line, one space below the middle line
      expect(note.getTopStaveOverflow(settings)).toBeCloseTo(3.5 * unit - 1 * unit - midStave, 5)
      expect(note.getBottomStaveOverflow(settings)).toBe(0)
    })

    it("accounts for an up flag sticking out above the end of the stem", () => {
      const withoutFlag = createNote("A", 4, "quarter")
      const withFlag = createNote("A", 4, "eighth")
      expect(withFlag.getTopStaveOverflow(settings)).toBeCloseTo(
        withoutFlag.getTopStaveOverflow(settings) + Flag8thUp.bBoxes.bBoxNE[1] * unit,
        5,
      )
    })

    it("accounts for a down flag sticking out below the end of the stem", () => {
      const withoutFlag = createNote("B", 4, "quarter")
      const withFlag = createNote("B", 4, "64th")
      expect(withFlag.getBottomStaveOverflow(settings)).toBeCloseTo(
        withoutFlag.getBottomStaveOverflow(settings) - Flag64thDown.bBoxes.bBoxSW[1] * unit,
        5,
      )
    })

    it("has no stem overflow for a whole note", () => {
      const note = createNote("B", 4, "whole")
      expect(note.getTopStaveOverflow(settings)).toBe(0)
      expect(note.getBottomStaveOverflow(settings)).toBe(0)
    })
  })

  describe("rendering", () => {
    const x = 100
    const y = 200

    it("draws a stem-up stem on the right edge of the notehead going up", () => {
      const note = createNote("G", 4)
      const renderer = createMockRenderer()
      note.setX(x)
      note.setY(y, settings)
      note.render(renderer, settings)

      const noteY = y + 1 * unit // G4 is one space below the middle line
      expect(renderer.drawRect).toHaveBeenCalledWith(
        x + 1.18 * unit - STEM_THICKNESS * unit,
        noteY - 3.5 * unit,
        STEM_THICKNESS * unit,
        3.5 * unit - STEM_HEIGHT_CUT * unit,
      )
    })

    it("draws a stem-down stem on the left edge of the notehead going down", () => {
      const note = createNote("C", 5)
      const renderer = createMockRenderer()
      note.setX(x)
      note.setY(y, settings)
      note.render(renderer, settings)

      const noteY = y - 0.5 * unit // C5 is half a space above the middle line
      expect(renderer.drawRect).toHaveBeenCalledWith(
        x,
        noteY + STEM_HEIGHT_CUT * unit,
        STEM_THICKNESS * unit,
        3.5 * unit - STEM_HEIGHT_CUT * unit,
      )
    })

    it("attaches a down flag to the bottom end of the stem", () => {
      const note = createNote("C", 5, "eighth")
      const renderer = createMockRenderer()
      note.setX(x)
      note.setY(y, settings)
      note.render(renderer, settings)

      const noteY = y - 0.5 * unit
      expect(renderer.drawGlyph).toHaveBeenCalledWith(getTextFromUnicode(Flag8thDown.symbol), x, noteY + 3.5 * unit)
    })

    it("attaches an up flag to the top end of the stem", () => {
      const note = createNote("G", 4, "eighth")
      const renderer = createMockRenderer()
      note.setX(x)
      note.setY(y, settings)
      note.render(renderer, settings)

      const noteY = y + 1 * unit
      expect(renderer.drawGlyph).toHaveBeenCalledWith(
        getTextFromUnicode(Flag8thUp.symbol),
        x + 1.18 * unit - STEM_THICKNESS * unit,
        noteY - 3.5 * unit,
      )
    })

    it("draws no stem for a whole note", () => {
      const note = createNote("C", 5, "whole")
      const renderer = createMockRenderer()
      note.setX(x)
      note.setY(y, settings)
      note.render(renderer, settings)

      expect(renderer.drawRect).not.toHaveBeenCalled()
    })
  })
})
