import { Beat, StemDirection } from "../model/Beat"
import { ScoreStorm } from "../ScoreStorm"
import { ICommand } from "./ICommand"

export type ChangeStemDirectionCommandParams = {
  beat: Beat
  direction?: StemDirection
}

/**
 * A command to force a note's stem direction ("up" or "down") or reset it to automatic (undefined).
 */
export class ChangeStemDirectionCommand implements ICommand {
  private beat: Beat
  private newDirection?: StemDirection
  private originalDirection?: StemDirection

  constructor({ beat, direction }: ChangeStemDirectionCommandParams) {
    if (direction !== undefined && direction !== "up" && direction !== "down") {
      throw new Error(`Invalid stem direction ${direction}`)
    }
    this.beat = beat
    this.newDirection = direction
  }

  execute(_scoreStorm: ScoreStorm) {
    if (this.beat.rest || !this.beat.notes?.length) {
      return
    }
    this.originalDirection = this.beat.stemDirection
    this.beat.stemDirection = this.newDirection
  }

  undo(_scoreStorm: ScoreStorm) {
    if (this.beat.rest || !this.beat.notes?.length) {
      return
    }
    this.beat.stemDirection = this.originalDirection
  }

  redo(scoreStorm: ScoreStorm) {
    this.execute(scoreStorm)
  }
}
