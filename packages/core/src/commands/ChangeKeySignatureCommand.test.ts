import { ChangeKeySignatureCommand } from "./ChangeKeySignatureCommand"
import { Score } from "../model/Score"
import { ScoreStorm } from "../ScoreStorm"

const scoreStorm = {} as ScoreStorm

describe("ChangeKeySignatureCommand", () => {
  it("should set the key on the global measure of the given measure", () => {
    const score = Score.createQuickScore({ numberOfMeasures: 4 })
    const measure = score.instruments[0].measures[2]

    new ChangeKeySignatureCommand({ measure, fifths: 3 }).execute(scoreStorm)

    expect(score.globalMeasures[2].key?.fifths).toBe(3)
  })

  it("should leave earlier measures on the previous key and carry the new key forward", () => {
    const score = Score.createQuickScore({ numberOfMeasures: 4 })
    const measure = score.instruments[0].measures[2]

    new ChangeKeySignatureCommand({ measure, fifths: -2 }).execute(scoreStorm)

    expect(score.getMeasureKeySignature(1)?.fifths).toBe(0)
    expect(score.getMeasureKeySignature(3)?.fifths).toBe(-2)
  })

  it("should restore the previous key on undo and reapply it on redo", () => {
    const score = Score.createQuickScore({ numberOfMeasures: 2 })
    const measure = score.instruments[0].measures[0]
    const command = new ChangeKeySignatureCommand({ measure, fifths: 4 })

    command.execute(scoreStorm)
    command.undo(scoreStorm)
    expect(score.globalMeasures[0].key?.fifths).toBe(0)

    command.redo(scoreStorm)
    expect(score.globalMeasures[0].key?.fifths).toBe(4)
  })

  it("should restore an unset key on undo", () => {
    const score = Score.createQuickScore({ numberOfMeasures: 2 })
    const measure = score.instruments[0].measures[1]
    const command = new ChangeKeySignatureCommand({ measure, fifths: 4 })

    command.execute(scoreStorm)
    command.undo(scoreStorm)

    expect(score.globalMeasures[1].key).toBeUndefined()
  })
})

describe("Measure.getCurrentKeySignature", () => {
  it("should inherit the key from the closest preceding measure that sets one", () => {
    const score = Score.createQuickScore({ numberOfMeasures: 4 })
    score.globalMeasures[2].key = undefined

    const measures = score.instruments[0].measures

    expect(measures[0].getCurrentKeySignature()?.fifths).toBe(0)
    expect(measures[3].getCurrentKeySignature()?.fifths).toBe(0)
  })

  it("should reflect a key change introduced mid-score", () => {
    const score = Score.createQuickScore({ numberOfMeasures: 4 })
    const measures = score.instruments[0].measures

    new ChangeKeySignatureCommand({ measure: measures[2], fifths: 5 }).execute(scoreStorm)

    expect(measures[1].getCurrentKeySignature()?.fifths).toBe(0)
    expect(measures[2].getCurrentKeySignature()?.fifths).toBe(5)
    expect(measures[3].getCurrentKeySignature()?.fifths).toBe(5)
  })
})
