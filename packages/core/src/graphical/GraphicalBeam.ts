import { Settings } from "../Settings"
import { IRenderer } from "../interfaces"
import { Beam } from "../model/Beam"
import { Beat, StemDirection } from "../model/Beat"
import { GraphicalNoteEvent, STEM_THICKNESS } from "./GraphicalNoteEvent"
import { GraphicalRestEvent } from "./GraphicalRestEvent"

// All the values are in stave spaces. Thickness and spacing are Bravura's engravingDefaults
const BEAM_THICKNESS = 0.5
const BEAM_SPACING = 0.25
const BEAM_STEP = BEAM_THICKNESS + BEAM_SPACING
const HOOK_LENGTH = 1
// Maximum vertical distance between the ends of a beam
const MAX_SLANT = 1
// Number of beams that fit a stem of the standard length, each next one makes the stem longer
const BEAMS_PER_STANDARD_STEM = 3

/**
 * One drawn line of the beam: either between two notes, or a hook at a single note
 */
interface BeamSegment {
  level: number // 1 is the primary beam
  startIndex: number
  endIndex: number
  hook?: "left" | "right"
}

/**
 * A primary beam with all its secondary beams and hooks.
 *
 * Vertical positions are calculated as a distance from the middle line in the direction of the stems ("height",
 * in stave spaces), so the calculations are the same for both stem directions.
 */
export class GraphicalBeam {
  readonly beam: Beam
  readonly notes: GraphicalNoteEvent[]
  readonly stemDirection: StemDirection
  readonly segments: BeamSegment[] = []

  private startX = 0
  private startHeight = 0 // outer edge of the primary beam at startX
  private slope = 0 // stave spaces per px
  private staveMiddleY = 0

  /**
   * Rests are skipped. Returns undefined when there are not enough notes to connect, such notes keep their flags.
   */
  static create(
    beam: Beam,
    graphicalByBeat: Map<Beat, GraphicalNoteEvent | GraphicalRestEvent>,
  ): GraphicalBeam | undefined {
    const notes = beam.events
      .map((beat) => graphicalByBeat.get(beat))
      .filter((graphical): graphical is GraphicalNoteEvent => graphical instanceof GraphicalNoteEvent)

    return notes.length > 1 ? new GraphicalBeam(beam, notes) : undefined
  }

  private constructor(beam: Beam, notes: GraphicalNoteEvent[]) {
    this.beam = beam
    this.notes = notes
    this.stemDirection = this.calculateStemDirection()
    this.collectSegments(beam, 1)

    for (const note of notes) {
      note.setBeamed(this.stemDirection)
    }
  }

  /**
   * A forced direction wins. Otherwise the note farthest from the middle line decides, stems go down in case of a tie.
   */
  private calculateStemDirection(): StemDirection {
    const forced = this.notes.find((note) => note.noteEvent.stemDirection)
    if (forced) {
      return forced.noteEvent.stemDirection!
    }

    const shifts = this.notes.map((note) => note.verticalShift)
    return Math.max(...shifts) > -Math.min(...shifts) ? "up" : "down"
  }

  private getNoteIndexes(beam: Beam): number[] {
    return beam.events
      .map((beat) => this.notes.findIndex((note) => note.noteEvent === beat))
      .filter((index) => index !== -1)
  }

  private collectSegments(beam: Beam, level: number, parent?: Beam) {
    const indexes = this.getNoteIndexes(beam)
    if (!indexes.length) {
      return
    }

    const startIndex = indexes[0]
    const endIndex = indexes[indexes.length - 1]
    this.segments.push({
      level,
      startIndex,
      endIndex,
      hook: startIndex === endIndex ? this.getHookDirection(beam, startIndex, parent) : undefined,
    })

    for (const child of beam.beams) {
      this.collectSegments(child, level + 1, beam)
    }
  }

  private getHookDirection(beam: Beam, index: number, parent?: Beam): "left" | "right" {
    // hooks never stick out of the primary beam
    if (index === 0) {
      return "right"
    }
    if (index === this.notes.length - 1) {
      return "left"
    }
    if (beam.direction === "left" || beam.direction === "right") {
      return beam.direction
    }
    return parent && this.getNoteIndexes(parent)[0] === index ? "right" : "left"
  }

  /**
   * Calculates the slant and makes the stems reach the beam. Requires x of the notes to be set.
   */
  calculateLayout(settings: Settings) {
    const stemThickness = STEM_THICKNESS * settings.unit
    const noteHeights = this.notes.map((note) => this.toHeight(note.verticalShift))
    const stemXs = this.notes.map((note) => note.getStemX(settings))
    const last = this.notes.length - 1

    this.startX = stemXs[0]
    this.slope = this.calculateSlant(noteHeights) / (stemXs[last] + stemThickness - this.startX)

    // move the beam away from the notes until every stem is long enough
    this.startHeight = Math.max(
      ...this.notes.map(
        (note, i) => noteHeights[i] + this.getMinStemLength(note, i) - this.slope * (stemXs[i] - this.startX),
      ),
    )

    this.notes.forEach((note, i) => {
      // the end of a stem is flat, so take its lower corner to keep it inside of a slanted beam
      const beamHeight = Math.min(this.getHeightAt(stemXs[i]), this.getHeightAt(stemXs[i] + stemThickness))
      note.stemLength = beamHeight - noteHeights[i]
    })
  }

  private calculateSlant(noteHeights: number[]): number {
    const first = noteHeights[0]
    const last = noteHeights[noteHeights.length - 1]
    const innerHeights = noteHeights.slice(1, -1)

    // the beam is flat when an inner note is as close to it as the outer notes, or closer
    if (innerHeights.some((height) => height >= Math.max(first, last))) {
      return 0
    }
    return Math.max(-MAX_SLANT, Math.min(MAX_SLANT, last - first))
  }

  private getMinStemLength(note: GraphicalNoteEvent, index: number): number {
    const levels = this.segments
      .filter(({ startIndex, endIndex }) => startIndex <= index && index <= endIndex)
      .map(({ level }) => level)
    const extraBeams = Math.max(0, Math.max(...levels) - BEAMS_PER_STANDARD_STEM)

    return note.calculateStemLength() + extraBeams * BEAM_STEP
  }

  /** Converts a distance from the middle line (positive = downward) to a height, and vice versa */
  private toHeight(verticalShift: number): number {
    return this.stemDirection === "up" ? -verticalShift : verticalShift
  }

  private getHeightAt(x: number): number {
    return this.startHeight + this.slope * (x - this.startX)
  }

  setY(staveMiddleY: number) {
    this.staveMiddleY = staveMiddleY
  }

  render(renderer: IRenderer, settings: Settings) {
    const currentColor = renderer.getColor()
    renderer.setColor(settings.mainColor)

    for (const segment of this.segments) {
      const [left, right] = this.getSegmentXs(segment, settings)
      const outerOffset = (segment.level - 1) * BEAM_STEP
      const innerOffset = outerOffset + BEAM_THICKNESS
      const getY = (x: number, offset: number) =>
        this.staveMiddleY + this.toHeight(this.getHeightAt(x) - offset) * settings.unit

      renderer.drawPolygon([
        [left, getY(left, outerOffset)],
        [right, getY(right, outerOffset)],
        [right, getY(right, innerOffset)],
        [left, getY(left, innerOffset)],
      ])
    }

    renderer.setColor(currentColor)
  }

  private getSegmentXs({ startIndex, endIndex, hook }: BeamSegment, settings: Settings): [number, number] {
    const stemThickness = STEM_THICKNESS * settings.unit
    const left = this.notes[startIndex].getStemX(settings)
    const right = this.notes[endIndex].getStemX(settings) + stemThickness

    if (!hook) {
      return [left, right]
    }

    // a hook takes at most half of the distance to the next stem
    const neighbour = this.notes[hook === "right" ? startIndex + 1 : startIndex - 1]
    const length = Math.min(HOOK_LENGTH * settings.unit, Math.abs(neighbour.getStemX(settings) - left) / 2)
    return hook === "right" ? [left, left + length] : [right - length, right]
  }

  getTopStaveOverflow(settings: Settings): number {
    return this.stemDirection === "up" ? this.getOverflow(settings) : 0
  }

  getBottomStaveOverflow(settings: Settings): number {
    return this.stemDirection === "down" ? this.getOverflow(settings) : 0
  }

  private getOverflow(settings: Settings): number {
    const endX = this.notes[this.notes.length - 1].getStemX(settings) + STEM_THICKNESS * settings.unit
    const height = Math.max(this.startHeight, this.getHeightAt(endX))
    return Math.max(height * settings.unit - settings.midStave, 0)
  }
}
