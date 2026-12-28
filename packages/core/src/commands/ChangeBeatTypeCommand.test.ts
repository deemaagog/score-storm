import { ChangeBeatTypeCommand } from "./ChangeBeatTypeCommand"
import { Beam } from "../model/Beam"
import { Beat } from "../model/Beat"
import { Measure } from "../model/Measure"
import { ScoreStorm } from "../ScoreStorm"

const scoreStorm = {} as ScoreStorm

const createBeamedMeasure = (numberOfNotes: number) => {
  const measure = new Measure()
  measure.events = Array.from(
    { length: numberOfNotes },
    () => new Beat({ duration: { base: "eighth" }, notes: [{ pitch: { step: "C", octave: 5 } }] }, measure),
  )
  measure.beams = [new Beam({ events: [...measure.events] })]
  return measure
}

const getBeamedIndexes = (measure: Measure) =>
  measure.beams.map((beam) => beam.events.map((event) => measure.events.indexOf(event)))

describe("ChangeBeatTypeCommand", () => {
  it.each([
    { numberOfNotes: 2, index: 1, expected: [] },
    { numberOfNotes: 4, index: 1, expected: [[2, 3]] },
    { numberOfNotes: 3, index: 2, expected: [[0, 1]] },
  ])("should take note $index out of a beam of $numberOfNotes", ({ numberOfNotes, index, expected }) => {
    const measure = createBeamedMeasure(numberOfNotes)

    new ChangeBeatTypeCommand({ beat: measure.events[index] }).execute(scoreStorm)

    expect(getBeamedIndexes(measure)).toEqual(expected)
  })

  it("should restore the note, its stem direction and beams on undo", () => {
    const measure = createBeamedMeasure(2)
    const beat = measure.events[0]
    beat.stemDirection = "down"
    const { notes } = beat
    const { beams } = measure
    const command = new ChangeBeatTypeCommand({ beat })

    command.execute(scoreStorm)
    command.undo(scoreStorm)

    expect(beat.rest).toBeUndefined()
    expect(beat.notes).toBe(notes)
    expect(beat.stemDirection).toBe("down")
    expect(measure.beams).toBe(beams)

    command.redo(scoreStorm)

    expect(beat.rest).toEqual({})
    expect(beat.notes).toBeUndefined()
    expect(measure.beams).toEqual([])
  })
})
