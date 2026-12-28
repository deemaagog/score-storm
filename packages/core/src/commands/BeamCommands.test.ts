import { BeamWithNextCommand } from "./BeamWithNextCommand"
import { UnbeamCommand } from "./UnbeamCommand"
import { Beam } from "../model/Beam"
import { Beat } from "../model/Beat"
import { Measure } from "../model/Measure"
import { ScoreStorm } from "../ScoreStorm"

const scoreStorm = {} as ScoreStorm

/** "r" prefix makes a rest */
const createMeasure = (...durations: string[]) => {
  const measure = new Measure()
  measure.events = durations.map((duration) => {
    const isRest = duration.startsWith("r")
    return new Beat(
      {
        duration: { base: isRest ? duration.slice(1) : duration },
        ...(isRest ? { rest: {} } : { notes: [{ pitch: { step: "C", octave: 5 } }] }),
      },
      measure,
    )
  })
  return measure
}

/** Describes beams by indexes of events in the measure */
const describeBeams = (measure: Measure, beams: Beam[] = measure.beams): unknown[] =>
  beams.map((beam) => {
    const indexes = beam.events.map((event) => measure.events.indexOf(event))
    return beam.beams.length ? [indexes, describeBeams(measure, beam.beams)] : [indexes]
  })

const beamWithNext = (measure: Measure, index: number) => {
  const command = new BeamWithNextCommand({ beat: measure.events[index] })
  command.execute(scoreStorm)
  return command
}

describe("BeamWithNextCommand", () => {
  it("should create, extend and merge beams", () => {
    const measure = createMeasure("eighth", "eighth", "eighth", "eighth")

    beamWithNext(measure, 0)
    beamWithNext(measure, 2)
    expect(describeBeams(measure)).toEqual([[[0, 1]], [[2, 3]]])

    beamWithNext(measure, 1)
    expect(describeBeams(measure)).toEqual([[[0, 1, 2, 3]]])
  })

  it("should connect secondary beams only between notes which are short enough", () => {
    const measure = createMeasure("16th", "32nd", "eighth")

    beamWithNext(measure, 0)
    expect(describeBeams(measure)).toEqual([[[0, 1], [[[0, 1], [[[1]]]]]]])

    beamWithNext(measure, 1)
    expect(describeBeams(measure)).toEqual([[[0, 1, 2], [[[0, 1], [[[1]]]]]]])
  })

  it("should add a hook to a short note beamed with a longer one", () => {
    const measure = createMeasure("eighth", "16th")

    beamWithNext(measure, 0)

    expect(describeBeams(measure)).toEqual([[[0, 1], [[[1]]]]])
  })

  it("should restore beams on undo and reapply on redo", () => {
    const measure = createMeasure("eighth", "eighth")
    const command = beamWithNext(measure, 0)

    command.undo(scoreStorm)
    expect(measure.beams).toEqual([])

    command.redo(scoreStorm)
    expect(describeBeams(measure)).toEqual([[[0, 1]]])
  })

  it("should not be available for long notes, rests, the last note and already beamed notes", () => {
    const measure = createMeasure("eighth", "quarter", "eighth", "reighth", "eighth", "eighth")
    beamWithNext(measure, 4)

    const available = measure.events.map((beat) => BeamWithNextCommand.canExecute(beat))

    expect(available).toEqual([false, false, false, false, false, false])
  })
})

describe("UnbeamCommand", () => {
  it("should keep the sides with at least two notes beamed", () => {
    const measure = createMeasure("eighth", "eighth", "eighth", "eighth")
    measure.beams = [new Beam({ events: [...measure.events] })]

    new UnbeamCommand({ beat: measure.events[1] }).execute(scoreStorm)

    expect(describeBeams(measure)).toEqual([[[2, 3]]])
  })

  it("should trim secondary beams and drop rests at the edges", () => {
    const measure = createMeasure("16th", "16th", "16th", "r16th", "16th", "16th")
    const [a, b, c, rest, d, e] = measure.events
    measure.beams = [
      new Beam({
        events: [a, b, c, rest, d, e],
        beams: [new Beam({ events: [a, b] }), new Beam({ events: [c, d, e] })],
      }),
    ]

    new UnbeamCommand({ beat: c }).execute(scoreStorm)

    expect(describeBeams(measure)).toEqual([
      [[0, 1], [[[0, 1]]]],
      [[4, 5], [[[4, 5]]]],
    ])
  })

  it("should restore beams on undo and reapply on redo", () => {
    const measure = createMeasure("eighth", "eighth")
    const beams = [new Beam({ events: [...measure.events] })]
    measure.beams = beams
    const command = new UnbeamCommand({ beat: measure.events[0] })

    command.execute(scoreStorm)
    expect(measure.beams).toEqual([])

    command.undo(scoreStorm)
    expect(measure.beams).toBe(beams)

    command.redo(scoreStorm)
    expect(measure.beams).toEqual([])
  })
})
