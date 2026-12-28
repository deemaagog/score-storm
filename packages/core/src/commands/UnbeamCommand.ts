import { Beam } from "../model/Beam"
import { Beat } from "../model/Beat"
import { ScoreStorm } from "../ScoreStorm"
import { ICommand } from "./ICommand"

export type UnbeamCommandParams = {
  beat: Beat
}

/**
 * A command to take a note out of its beam. The notes before and after it stay beamed if there are at least two
 * of them on the same side.
 */
export class UnbeamCommand implements ICommand {
  private beat: Beat
  private originalBeams?: Beam[]

  static canExecute(beat: Beat): boolean {
    return !!beat.notes?.length && beat.measure.beams.some(({ events }) => events.includes(beat))
  }

  constructor({ beat }: UnbeamCommandParams) {
    this.beat = beat
  }

  execute(_scoreStorm: ScoreStorm) {
    this.originalBeams = undefined
    if (!UnbeamCommand.canExecute(this.beat)) {
      return
    }

    const measure = this.beat.measure
    this.originalBeams = measure.beams
    measure.beams = measure.beams.flatMap((beam) => {
      const index = beam.events.indexOf(this.beat)
      if (index === -1) {
        return [beam]
      }
      return [beam.events.slice(0, index), beam.events.slice(index + 1)].flatMap((side) => this.trim(beam, side))
    })
  }

  undo(_scoreStorm: ScoreStorm) {
    if (this.originalBeams) {
      this.beat.measure.beams = this.originalBeams
    }
  }

  redo(scoreStorm: ScoreStorm) {
    this.execute(scoreStorm)
  }

  /** Returns the part of the beam over one side of the removed note, or nothing if there is nothing to connect */
  private trim(beam: Beam, side: Beat[]): Beam[] {
    const noteIndexes = side.flatMap((beat, i) => (beat.notes?.length ? [i] : []))
    if (noteIndexes.length < 2) {
      return []
    }
    // a beam should not start or end with a rest after the split
    const events = side.slice(noteIndexes[0], noteIndexes[noteIndexes.length - 1] + 1)
    return [this.restrict(beam, events)!]
  }

  private restrict(beam: Beam, allowed: Beat[]): Beam | undefined {
    const events = beam.events.filter((event) => allowed.includes(event))
    if (!events.length) {
      return
    }
    return new Beam({
      events,
      beams: beam.beams.flatMap((child) => this.restrict(child, allowed) ?? []),
      direction: beam.direction,
    })
  }
}
