import { Measure } from "./Measure"

export type Pitch = {
  alter?: number
  octave: number
  step: string
}

export type AccidentalDisplay = {
  show: boolean
}

export type Note = {
  pitch: Pitch
  accidentalDisplay?: AccidentalDisplay
}

export type NoteDuration = {
  base: string // duplexMaxima maxima longa breve whole half quarter eighth 16th 32nd 64th 128th 256th 512th 1024th 2048th 4096th
  dots?: number
}

type Rest = {
  position?: number
}

export type StemDirection = "up" | "down"

export class Beat {
  readonly uid = crypto.randomUUID()
  duration: NoteDuration
  durationValue: number
  notes?: Note[]
  rest?: Rest
  /**
   * Forced stem direction (MNX event "stemDirection"). When it is not set, the direction is chosen automatically
   * by the renderer based on the position of the note.
   */
  stemDirection?: StemDirection
  measure!: Measure

  constructor(
    params: { duration?: NoteDuration; notes?: Note[]; rest?: Rest; stemDirection?: StemDirection },
    measure: Measure,
  ) {
    const { duration, notes, rest, stemDirection } = params

    if (!duration) {
      throw new Error(`Duration is not defined`)
    }
    if (notes && notes.length > 1) {
      throw new Error(`Chords are not supported`)
    }
    if (stemDirection !== undefined && stemDirection !== "up" && stemDirection !== "down") {
      throw new Error(`Invalid stem direction ${stemDirection}`)
    }

    this.measure = measure

    this.duration = duration
    this.notes = notes
    this.rest = rest
    this.stemDirection = stemDirection

    this.durationValue = this.getDurationValue(duration.base)
  }

  getDurationValue(base: string): number {
    switch (base) {
      case "whole":
        return 1
      case "half":
        return 1 / 2
      case "quarter":
        return 1 / 4
      case "eighth":
        return 1 / 8
      case "16th":
        return 1 / 16
      case "32nd":
        return 1 / 32
      case "64th":
        return 1 / 64
      default:
        throw new Error(`Note duration ${base} is not supported`)
    }
  }
}
