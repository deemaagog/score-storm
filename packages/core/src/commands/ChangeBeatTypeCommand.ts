import { Beam } from "../model/Beam"
import { Beat, Note, StemDirection } from "../model/Beat"
import { ScoreStorm } from "../ScoreStorm"
import { ICommand } from "./ICommand"
import { removeFromBeams } from "./removeFromBeams"

type ChangeBeatTypeCommandParams = {
  beat: Beat
}

/**
 * A command to change a beat type (note to rest or rest to note).
 * A note which becomes a rest is taken out of its beam.
 */
export class ChangeBeatTypeCommand implements ICommand {
  private beat: Beat
  private original!: {
    rest: Beat["rest"]
    notes?: Note[]
    stemDirection?: StemDirection
    beams: Beam[]
  }

  constructor({ beat }: ChangeBeatTypeCommandParams) {
    this.beat = beat
  }

  execute(_scoreStorm: ScoreStorm) {
    const { rest, notes, stemDirection, measure } = this.beat
    this.original = { rest, notes, stemDirection, beams: measure.beams }

    // if rest, make it note and vice versa
    if (this.beat.rest) {
      this.beat.rest = undefined
      this.beat.notes = [
        {
          pitch: this.beat.measure.getCurrentClef().getMiddleLinePitch(),
        },
      ]
    } else {
      this.beat.rest = {}
      this.beat.notes = undefined
      // a rest has no stem, so a forced stem direction would be meaningless
      this.beat.stemDirection = undefined
      measure.beams = removeFromBeams(measure.beams, this.beat)
    }
  }

  undo(_scoreStorm: ScoreStorm) {
    const { beams, ...beat } = this.original
    Object.assign(this.beat, beat)
    this.beat.measure.beams = beams
  }

  redo(scoreStorm: ScoreStorm) {
    this.execute(scoreStorm)
  }
}
