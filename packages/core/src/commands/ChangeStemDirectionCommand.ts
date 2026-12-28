import { Beat, StemDirection } from "../model/Beat"
import { ScoreStorm } from "../ScoreStorm"
import { ICommand } from "./ICommand"

export type ChangeStemDirectionCommandParams = {
  beat: Beat
  direction?: StemDirection
}

/**
 * A command to force a note's stem direction ("up" or "down") or reset it to automatic (undefined).
 * Beamed notes share the stem direction, so the command applies to every note under the same beam.
 */
export class ChangeStemDirectionCommand implements ICommand {
  private beat: Beat
  private newDirection?: StemDirection
  private originalDirections: Map<Beat, StemDirection | undefined> = new Map()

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
    const beam = this.beat.measure.beams.find(({ events }) => events.includes(this.beat))
    const beats = beam ? beam.events.filter((beat) => beat.notes?.length) : [this.beat]

    this.originalDirections = new Map(beats.map((beat) => [beat, beat.stemDirection]))
    for (const beat of beats) {
      beat.stemDirection = this.newDirection
    }
  }

  undo(_scoreStorm: ScoreStorm) {
    for (const [beat, direction] of this.originalDirections) {
      beat.stemDirection = direction
    }
  }

  redo(scoreStorm: ScoreStorm) {
    this.execute(scoreStorm)
  }
}
