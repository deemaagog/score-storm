import { note } from "@tonaljs/pitch-note"
import { Settings } from "../Settings"
import { IRenderer } from "../interfaces"
import { Note, Beat, StemDirection } from "../model/Beat"
import { getTextFromUnicode } from "../utils"
import { DoubleFlat, DoubleSharp, Flat, Natural, Sharp } from "./glyphs/accidental"
import { NoteheadHalf, NoteheadQuarter, NoteheadWhole } from "./glyphs/notehead"
import {
  Flag8thUp,
  Flag16thUp,
  Flag32ndUp,
  Flag64thUp,
  Flag8thDown,
  Flag16thDown,
  Flag32ndDown,
  Flag64thDown,
} from "./glyphs/flag"
import { BBox, Glyph, IGraphical } from "./interfaces"

export const STEM_THICKNESS = 0.12
// Standard stem length (in stave spaces). Notes far from the staff get a longer stem, see calculateStemLength
const STEM_HEIGHT = 3.5
const STEM_HEIGHT_CUT = 0.17

const LEDGER_LINE_LENGTH = 1.8

type GlyphMap = Record<string, Glyph>
type FlagMap = Record<string, Glyph>
type GlyphAccidentalMap = Record<number, Glyph>

export class GraphicalNoteEvent implements IGraphical {
  readonly id: string
  readonly noteEvent: Beat
  height!: number
  width!: number
  noteheadGlyph!: Glyph
  verticalShift!: number // value in stave spaces
  drawStem!: boolean
  stemDirection!: StemDirection
  stemLength!: number // value in stave spaces, measured from the notehead center
  x!: number
  y!: number
  accidentalGlyph?: Glyph
  accidentalWidth?: number
  flagGlyph?: Glyph
  flagWidth?: number

  static glyphMap: GlyphMap = {
    whole: NoteheadWhole,
    half: NoteheadHalf,
    quarter: NoteheadQuarter,
    eighth: NoteheadQuarter,
    "16th": NoteheadQuarter,
    "32nd": NoteheadQuarter,
    "64th": NoteheadQuarter,
  }

  static flagMap: Record<StemDirection, FlagMap> = {
    up: {
      eighth: Flag8thUp,
      "16th": Flag16thUp,
      "32nd": Flag32ndUp,
      "64th": Flag64thUp,
    },
    down: {
      eighth: Flag8thDown,
      "16th": Flag16thDown,
      "32nd": Flag32ndDown,
      "64th": Flag64thDown,
    },
  }

  static glyphAccidentalMap: GlyphAccidentalMap = {
    [-2]: DoubleFlat,
    [-1]: Flat,
    [0]: Natural,
    [1]: Sharp,
    [2]: DoubleSharp,
  }

  constructor(noteEvent: Beat) {
    this.id = `gne-${noteEvent.uid}`
    this.noteEvent = noteEvent
    this.calculateMetrics(noteEvent)
  }

  calculateMetrics(noteEvent: Beat) {
    const duration = noteEvent.duration?.base

    if (duration !== "whole") {
      this.drawStem = true
    }

    // for now only first note in chord
    const firstNote = noteEvent.notes![0]
    const showAccidentals = !!firstNote.accidentalDisplay?.show
    const accidental = firstNote.pitch.alter || 0
    const accidentalGlyph = GraphicalNoteEvent.glyphAccidentalMap[accidental as keyof GlyphAccidentalMap]
    if (typeof accidental === "number" && !accidentalGlyph) {
      throw new Error(`Invalid accidental ${accidental}`)
    }
    if (showAccidentals) {
      this.accidentalGlyph = accidentalGlyph
    }

    this.verticalShift = this.calculateVerticalShift()
    this.stemDirection = this.calculateStemDirection()
    this.stemLength = this.calculateStemLength()

    this.noteheadGlyph = GraphicalNoteEvent.glyphMap[duration as keyof GlyphMap]

    this.flagGlyph = GraphicalNoteEvent.flagMap[this.stemDirection][duration as keyof FlagMap]
    if (this.flagGlyph) {
      this.flagWidth = this.flagGlyph.bBoxes.bBoxNE[0] - this.flagGlyph.bBoxes.bBoxSW[0]
    }

    // TODO: this validation has to be done at score model level
    if (!this.noteheadGlyph) {
      throw new Error(`Invalid duration ${duration}`)
    }

    const glyphHeight = this.noteheadGlyph.bBoxes.bBoxNE[1] - this.noteheadGlyph.bBoxes.bBoxSW[1]

    this.height = glyphHeight

    const glyphWidth = this.noteheadGlyph.bBoxes.bBoxNE[0] - this.noteheadGlyph.bBoxes.bBoxSW[0]

    this.width = glyphWidth

    if (this.accidentalGlyph) {
      const accidentalGlyphWidth = this.accidentalGlyph.bBoxes.bBoxNE[0] - this.accidentalGlyph.bBoxes.bBoxSW[0]
      this.accidentalWidth = accidentalGlyphWidth
    }
  }

  setX(x: number): void {
    this.x = x
  }

  setY(staveMiddleY: number, settings: Settings): void {
    this.y = staveMiddleY + this.verticalShift * settings.unit
  }

  /**
   * Joins the note to a beam: the direction is shared by all the notes of the beam, and the beam replaces the flag.
   * Has to be called before the horizontal layout, since the flag takes horizontal space.
   */
  setBeamed(stemDirection: StemDirection): void {
    this.stemDirection = stemDirection
    this.stemLength = this.calculateStemLength()
    this.flagGlyph = undefined
    this.flagWidth = undefined
  }

  /** Left edge of the stem: it is attached to the right edge of the notehead when it goes up, to the left otherwise */
  getStemX(settings: Settings): number {
    return this.stemDirection === "up" ? this.x + this.width * settings.unit - STEM_THICKNESS * settings.unit : this.x
  }

  private getNoteheadX(settings: Settings): number {
    return this.x - this.noteheadGlyph.bBoxes.bBoxSW[0] * settings.unit
  }

  private getAccidentalX(settings: Settings): number {
    return (
      this.x - this.getBeatOffsetLeft() * settings.unit - this.accidentalGlyph!.bBoxes.bBoxSW[0] * settings.unit
    )
  }

  getBBox(settings: Settings): BBox {
    const noteheadX = this.getNoteheadX(settings)
    let x = noteheadX
    let right = noteheadX + this.width * settings.unit

    if (this.accidentalGlyph) {
      const accidentalX = this.getAccidentalX(settings)
      x = Math.min(x, accidentalX)
      right = Math.max(right, accidentalX + this.accidentalWidth! * settings.unit)
    }

    return {
      x,
      y: this.y - this.noteheadGlyph.bBoxes.bBoxNE[1] * settings.unit,
      width: right - x,
      height: this.height * settings.unit,
    }
  }

  render(renderer: IRenderer, settings: Settings) {
    const currentColor = renderer.getColor()
    const noteheadX = this.getNoteheadX(settings)

    if (this.accidentalGlyph) {
      renderer.setColor(settings.mainColor)
      renderer.drawGlyph(getTextFromUnicode(this.accidentalGlyph.symbol), this.getAccidentalX(settings), this.y)
    }

    // draw ledger lines
    if (Math.abs(this.verticalShift) >= 3) {
      renderer.setColor(settings.staveLineColor)

      const ledgerLineX = noteheadX - ((LEDGER_LINE_LENGTH - this.width) * settings.unit) / 2

      const ledgerLineLength = LEDGER_LINE_LENGTH * settings.unit
      const ledgerLineThickness = settings.staffLineThickness
      const ledgerLineCount = Math.floor(Math.abs(this.verticalShift)) - 2

      // render ledger lines above or below the stave
      const ledgerLineDirection = this.verticalShift > 0 ? -1 : 1
      const staveCenterY = this.y - this.verticalShift * settings.unit
      for (let i = 0; i < ledgerLineCount; i++) {
        const ledgerLineY =
          staveCenterY - ledgerLineDirection * (i + 3) * settings.unit - settings.staffLineThickness / 2
        renderer.drawRect(ledgerLineX, ledgerLineY, ledgerLineLength, ledgerLineThickness)
      }
    }

    // draw stem and flag
    if (this.drawStem) {
      renderer.setColor(settings.mainColor)
      const stemThickness = STEM_THICKNESS * settings.unit
      const stemLength = this.stemLength * settings.unit
      const stemHeightCut = STEM_HEIGHT_CUT * settings.unit
      const stemX = this.getStemX(settings)

      if (this.stemDirection === "up") {
        renderer.drawRect(stemX, this.y - stemLength, stemThickness, stemLength - stemHeightCut)

        if (this.flagGlyph) {
          renderer.drawGlyph(
            getTextFromUnicode(this.flagGlyph.symbol),
            stemX - this.flagGlyph.bBoxes.bBoxSW[0] * settings.unit,
            this.y - stemLength,
          )
        }
      } else {
        renderer.drawRect(stemX, this.y + stemHeightCut, stemThickness, stemLength - stemHeightCut)

        if (this.flagGlyph) {
          renderer.drawGlyph(
            getTextFromUnicode(this.flagGlyph.symbol),
            stemX - this.flagGlyph.bBoxes.bBoxSW[0] * settings.unit,
            this.y + stemLength,
          )
        }
      }
    }

    if (this.noteEvent.duration?.dots && this.noteEvent.duration.dots > 0) {
      const dotVerticalShift = Number.isInteger(this.verticalShift) ? -0.5 : 0
      let x = this.x + this.width * settings.unit
      if (this.flagGlyph && this.stemDirection === "up") {
        x += (this.flagWidth! + settings.dotMargin / 4) * settings.unit
      } else {
        // the flag of a stem-down note hangs below the notehead, so dots don't have to clear it
        x += settings.dotMargin * settings.unit
      }
      for (let i = 0; i < this.noteEvent.duration.dots; i++) {
        renderer.drawCircle(
          x + i * settings.spaceBetweenDots * settings.unit,
          this.y + dotVerticalShift * settings.unit,
          settings.unit * settings.dotRadius,
        )
      }
    }

    renderer.setColor(currentColor)
    renderer.drawGlyph(getTextFromUnicode(this.noteheadGlyph.symbol), noteheadX, this.y)
  }

  calculateVerticalShift(): number {
    const pitch = this.noteEvent.notes![0].pitch

    // TODO: account for clef changes
    const clef = this.noteEvent.measure.getCurrentClef()

    const middlePitch = clef.getMiddleLinePitch()

    const pitchNote = note(`${pitch.step}${pitch.octave}`)
    const middlePitchNote = note(`${middlePitch.step}${middlePitch.octave}`)

    const distance = pitchNote.step - middlePitchNote.step + (pitchNote.oct! - middlePitchNote.oct!) * 7

    return -distance / 2
  }

  /**
   * A forced direction from the model wins. Otherwise notes on the middle line or above it get stems down,
   * notes below it get stems up. verticalShift is positive below the middle line.
   */
  calculateStemDirection(): StemDirection {
    return this.noteEvent.stemDirection ?? (this.verticalShift > 0 ? "up" : "down")
  }

  /**
   * Standard stem length, extended for notes far from the staff so that the stem reaches the middle line.
   * A stem that points away from the middle line (possible only with a forced direction) keeps the standard length.
   */
  calculateStemLength(): number {
    const pointsToMiddleLine =
      (this.stemDirection === "up" && this.verticalShift > 0) ||
      (this.stemDirection === "down" && this.verticalShift < 0)

    return pointsToMiddleLine ? Math.max(STEM_HEIGHT, Math.abs(this.verticalShift)) : STEM_HEIGHT
  }

  getBeatOffsetLeft(): number {
    let offsetLeft = 0
    if (this.accidentalGlyph) {
      offsetLeft += this.accidentalWidth! + 0.5
    }
    return offsetLeft
  }

  getBeatOffsetRight(): number {
    let offsetRight = this.width

    if (this.flagGlyph) {
      const flagWidth = this.flagGlyph.bBoxes.bBoxNE[0] - this.flagGlyph.bBoxes.bBoxSW[0]

      if (this.stemDirection === "up") {
        // the flag starts at the stem on the right edge of the notehead and extends further to the right
        offsetRight = offsetRight - STEM_THICKNESS + flagWidth
      } else {
        // the stem is on the left edge of the notehead, so the flag extends right from there
        offsetRight = Math.max(offsetRight, flagWidth)
      }
    }
    return offsetRight
  }

  getTopStaveOverflow(settings: Settings) {
    const noteOverflow = Math.max(
      this.noteheadGlyph.bBoxes.bBoxNE[1] * settings.unit - this.verticalShift * settings.unit - settings.midStave,
      0,
    )

    if (!this.drawStem || this.stemDirection === "down") {
      return noteOverflow
    }

    // the stem goes up, and a flag can stick out above the end of the stem
    const stemEndOverflow = this.stemLength * settings.unit - this.verticalShift * settings.unit - settings.midStave
    const flagOverflow = this.flagGlyph ? Math.max(this.flagGlyph.bBoxes.bBoxNE[1], 0) * settings.unit : 0

    return Math.max(noteOverflow, stemEndOverflow + flagOverflow)
  }

  getBottomStaveOverflow(settings: Settings) {
    const overflowGlyph = this.accidentalGlyph ?? this.noteheadGlyph
    const noteOverflow = Math.max(
      -overflowGlyph.bBoxes.bBoxSW[1] * settings.unit + this.verticalShift * settings.unit - settings.midStave,
      0,
    )

    if (!this.drawStem || this.stemDirection === "up") {
      return noteOverflow
    }

    // the stem goes down, and a flag can stick out below the end of the stem
    const stemEndOverflow = (this.verticalShift + this.stemLength) * settings.unit - settings.midStave
    const flagOverflow = this.flagGlyph ? Math.max(-this.flagGlyph.bBoxes.bBoxSW[1], 0) * settings.unit : 0

    return Math.max(noteOverflow, stemEndOverflow + flagOverflow)
  }
}
