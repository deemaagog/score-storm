export interface ScoreStormSettings {
  debug?: {
    bBoxes: boolean
  }
  editor?: {
    enable: boolean
    styles: {
      hoverColor: string
      selectColor: string
    }
  }
}

const NUMBER_OF_STAFF_LINES = 5 // hardcode for now
// Staff space (distance between two adjacent staff lines) in px, used until a layout sets its own
const DEFAULT_STAFF_SPACE = 16

export class Settings {
  fontSize!: number
  unit!: number
  numberOfStaffLines!: number
  staffLineThickness!: number
  clefMargin!: number
  keySignatureMargin!: number
  timeSignatureMargin!: number
  dotMargin!: number
  dotRadius!: number
  spaceBetweenDots!: number
  contentMargin!: number
  barLineThickness!: number
  barlineHeight!: number
  midStave!: number
  mainColor!: string
  staveLineColor!: string

  spaceBetweenStaveRows!: number
  spaceBetweenInstrumentsRows!: number

  // Horizontal spacing (staff spaces): rhythmicGap = max(minGap, quarterIdealGap * duration^durationExponent);
  // glyphRodPadding is extra air between a previous glyph and a same-staff accidental.
  quarterIdealGap!: number
  minGap!: number
  durationExponent!: number
  glyphRodPadding!: number

  debug?: {
    bBoxes: boolean
  }
  editor!: {
    enable: boolean
    styles: {
      hoverColor: string
      selectColor: string
    }
  }

  constructor(options?: ScoreStormSettings) {
    const { editor, debug } = options || {}
    this.setStaffSpace(DEFAULT_STAFF_SPACE)
    this.numberOfStaffLines = NUMBER_OF_STAFF_LINES
    this.clefMargin = 1
    this.keySignatureMargin = 1
    this.timeSignatureMargin = 1
    this.contentMargin = 2
    this.mainColor = "black"
    this.staveLineColor = "#666666"

    this.dotMargin = 0.75
    this.spaceBetweenDots = 0.75
    this.dotRadius = 0.2

    this.spaceBetweenStaveRows = 6
    this.spaceBetweenInstrumentsRows = 5

    this.quarterIdealGap = 4
    this.minGap = 1.75
    this.durationExponent = 0.5
    this.glyphRodPadding = 0.5

    // default editor settings
    this.editor = {
      enable: false,
      styles: {
        hoverColor: "royalblue",
        selectColor: "green",
      },
      ...editor,
    }
    this.debug = debug
  }

  /**
   * Sets the staff space (distance between two adjacent staff lines) in px and updates everything derived from it.
   * Layouts call this on every render, so the staff size always matches the current layout.
   */
  setStaffSpace(staffSpace: number) {
    this.unit = staffSpace
    // SMuFL: the em square is four staff spaces, so glyphs scale with the staff
    this.fontSize = staffSpace * 4
    this.staffLineThickness = this.unit / 8
    this.barLineThickness = this.staffLineThickness * 1.2
    this.barlineHeight = this.unit * 4 + this.staffLineThickness
    this.midStave = this.barlineHeight / 2
  }
}
