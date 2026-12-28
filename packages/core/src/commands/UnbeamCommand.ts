import { Beam } from "../model/Beam"
import { Beat } from "../model/Beat"
import { ScoreStorm } from "../ScoreStorm"
import { ICommand } from "./ICommand"
import { removeFromBeams } from "./removeFromBeams"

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
    measure.beams = removeFromBeams(measure.beams, this.beat)
  }

  undo(_scoreStorm: ScoreStorm) {
    if (this.originalBeams) {
      this.beat.measure.beams = this.originalBeams
    }
  }

  redo(scoreStorm: ScoreStorm) {
    this.execute(scoreStorm)
  }
}
