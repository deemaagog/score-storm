import { KeySignature } from "../model/KeySignature"
import { Measure } from "../model/Measure"
import { ScoreStorm } from "../ScoreStorm"
import { ICommand } from "./ICommand"

type ChangeKeySignatureCommandParams = {
  measure: Measure
  fifths: number
}

/**
 * Changes the key signature starting at the given measure (score-wide via GlobalMeasure).
 */
export class ChangeKeySignatureCommand implements ICommand {
  private readonly measure: Measure
  private readonly newKey: KeySignature
  private previousKey: KeySignature | undefined

  constructor({ measure, fifths }: ChangeKeySignatureCommandParams) {
    this.measure = measure
    this.newKey = new KeySignature(fifths)
  }

  execute(_scoreStorm: ScoreStorm) {
    const globalMeasure = this.measure.getGlobalMeasure()
    this.previousKey = globalMeasure.key
    globalMeasure.key = this.newKey
  }

  undo(_scoreStorm: ScoreStorm) {
    this.measure.getGlobalMeasure().key = this.previousKey
  }

  redo(scoreStorm: ScoreStorm) {
    this.execute(scoreStorm)
  }
}
