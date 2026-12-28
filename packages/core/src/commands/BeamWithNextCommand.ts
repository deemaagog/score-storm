import { Beam } from "../model/Beam"
import { Beat } from "../model/Beat"
import { Measure } from "../model/Measure"
import { ScoreStorm } from "../ScoreStorm"
import { ICommand } from "./ICommand"

export type BeamWithNextCommandParams = {
  beat: Beat
}

/** Number of beams the note needs: 1 for eighth, 2 for 16th, etc. Zero or less means it can't be beamed */
const getBeamCount = (beat: Beat): number => Math.log2(1 / beat.durationValue) - 2

const isBeamable = (beat: Beat | undefined): beat is Beat => !!beat?.notes?.length && getBeamCount(beat) >= 1

/**
 * A command to beam a note with the following one of the same measure. Beams the two notes already belong to are
 * merged, and their secondary beams are kept.
 */
export class BeamWithNextCommand implements ICommand {
  private beat: Beat
  private originalBeams?: Beam[]

  static canExecute(beat: Beat): boolean {
    const { events, beams } = beat.measure
    const next = events[events.indexOf(beat) + 1]
    return (
      isBeamable(beat) && isBeamable(next) && !beams.some((b) => b.events.includes(beat) && b.events.includes(next))
    )
  }

  constructor({ beat }: BeamWithNextCommandParams) {
    this.beat = beat
  }

  execute(_scoreStorm: ScoreStorm) {
    this.originalBeams = undefined
    if (!BeamWithNextCommand.canExecute(this.beat)) {
      return
    }

    const measure = this.beat.measure
    const next = measure.events[measure.events.indexOf(this.beat) + 1]
    const left = measure.beams.find(({ events }) => events.includes(this.beat))
    const right = measure.beams.find(({ events }) => events.includes(next))
    const merged = this.merge(
      measure,
      left ?? new Beam({ events: [this.beat] }),
      right ?? new Beam({ events: [next] }),
      next,
      1,
    )

    this.originalBeams = measure.beams
    measure.beams = [...measure.beams.filter((beam) => beam !== left && beam !== right), merged]
  }

  undo(_scoreStorm: ScoreStorm) {
    if (this.originalBeams) {
      this.beat.measure.beams = this.originalBeams
    }
  }

  redo(scoreStorm: ScoreStorm) {
    this.execute(scoreStorm)
  }

  /** Merges two neighbouring beams of the same level, then does the same for the beams of the next level */
  private merge(measure: Measure, left: Beam, right: Beam, next: Beat, level: number): Beam {
    const events = measure.events.filter((event) => left.events.includes(event) || right.events.includes(event))
    const children = [...left.beams, ...right.beams]

    // the two notes are connected on the next level only when both of them are short enough
    const childLevel = level + 1
    if (getBeamCount(this.beat) < childLevel || getBeamCount(next) < childLevel) {
      // a note which was not beamed before still needs its own beams, they become hooks
      for (const beat of [this.beat, next]) {
        if (getBeamCount(beat) >= childLevel && !children.some((child) => child.events.includes(beat))) {
          children.push(this.createHook(beat, childLevel))
        }
      }
    } else {
      const takeChild = (beat: Beat) => {
        const index = children.findIndex((child) => child.events.includes(beat))
        return index === -1 ? new Beam({ events: [beat] }) : children.splice(index, 1)[0]
      }
      children.push(this.merge(measure, takeChild(this.beat), takeChild(next), next, childLevel))
    }

    children.sort((a, b) => measure.events.indexOf(a.events[0]) - measure.events.indexOf(b.events[0]))

    return new Beam({ events, beams: children })
  }

  /** A single note beam of the given level, with all the deeper levels the note needs */
  private createHook(beat: Beat, level: number): Beam {
    return new Beam({
      events: [beat],
      beams: getBeamCount(beat) > level ? [this.createHook(beat, level + 1)] : [],
    })
  }
}
