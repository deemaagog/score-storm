import { ChangeStemDirectionCommand } from "./ChangeStemDirectionCommand"
import { Beam } from "../model/Beam"
import { Beat } from "../model/Beat"
import { Measure } from "../model/Measure"
import { ScoreStorm } from "../ScoreStorm"

const scoreStorm = {} as ScoreStorm

const createNoteBeat = (stemDirection?: "up" | "down") =>
  new Beat(
    {
      duration: { base: "quarter" },
      notes: [{ pitch: { step: "C", octave: 5 } }],
      stemDirection,
    },
    new Measure(),
  )

const createRestBeat = () =>
  new Beat(
    {
      duration: { base: "quarter" },
      rest: {},
    },
    new Measure(),
  )

describe("ChangeStemDirectionCommand", () => {
  it("should set forced stem direction to up or down", () => {
    const beat = createNoteBeat()

    new ChangeStemDirectionCommand({ beat, direction: "up" }).execute(scoreStorm)
    expect(beat.stemDirection).toBe("up")

    new ChangeStemDirectionCommand({ beat, direction: "down" }).execute(scoreStorm)
    expect(beat.stemDirection).toBe("down")
  })

  it("should reset forced stem direction to automatic when direction is undefined", () => {
    const beat = createNoteBeat("up")

    new ChangeStemDirectionCommand({ beat }).execute(scoreStorm)
    expect(beat.stemDirection).toBeUndefined()
  })

  it("should restore previous stem direction on undo and reapply on redo", () => {
    const beat = createNoteBeat("down")
    const command = new ChangeStemDirectionCommand({ beat, direction: "up" })

    command.execute(scoreStorm)
    expect(beat.stemDirection).toBe("up")

    command.undo(scoreStorm)
    expect(beat.stemDirection).toBe("down")

    command.redo(scoreStorm)
    expect(beat.stemDirection).toBe("up")
  })

  it("should restore undefined on undo when beat was previously automatic", () => {
    const beat = createNoteBeat()
    const command = new ChangeStemDirectionCommand({ beat, direction: "up" })

    command.execute(scoreStorm)
    expect(beat.stemDirection).toBe("up")

    command.undo(scoreStorm)
    expect(beat.stemDirection).toBeUndefined()
  })

  it("should apply to all the notes under the same beam and restore each of them on undo", () => {
    const beats = [createNoteBeat("down"), createNoteBeat(), createNoteBeat("down")]
    const measure = beats[0].measure
    measure.beams = [new Beam({ events: beats })]
    beats.forEach((beat) => (beat.measure = measure))
    const command = new ChangeStemDirectionCommand({ beat: beats[1], direction: "up" })

    command.execute(scoreStorm)
    expect(beats.map((beat) => beat.stemDirection)).toEqual(["up", "up", "up"])

    command.undo(scoreStorm)
    expect(beats.map((beat) => beat.stemDirection)).toEqual(["down", undefined, "down"])
  })

  it("should be a no-op for rests", () => {
    const rest = createRestBeat()
    const command = new ChangeStemDirectionCommand({ beat: rest, direction: "up" })

    command.execute(scoreStorm)
    expect(rest.stemDirection).toBeUndefined()

    command.undo(scoreStorm)
    expect(rest.stemDirection).toBeUndefined()
  })

  it("should throw on invalid stem direction", () => {
    const beat = createNoteBeat()
    expect(() => new ChangeStemDirectionCommand({ beat, direction: "left" as any })).toThrow(
      "Invalid stem direction left",
    )
  })
})
