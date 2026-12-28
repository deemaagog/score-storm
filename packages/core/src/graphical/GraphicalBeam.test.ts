import { vi } from "vitest"
import { GraphicalBeam } from "./GraphicalBeam"
import { GraphicalNoteEvent } from "./GraphicalNoteEvent"
import { GraphicalRestEvent } from "./GraphicalRestEvent"
import { Settings } from "../Settings"
import { IRenderer } from "../interfaces"
import { Beam } from "../model/Beam"
import { Beat, StemDirection } from "../model/Beat"
import { Clef } from "../model/Clef"
import { Instrument } from "../model/Instrument"
import { Measure } from "../model/Measure"

const settings = new Settings()
const unit = settings.unit
const NOTE_DISTANCE = 4 * unit

type Point = [number, number]

// "C5" is a note, "rest" is a rest. Treble clef: B4 is the middle line
const createBeats = (names: string[], base = "eighth", stemDirections: (StemDirection | undefined)[] = []) => {
  const measure = new Measure()
  measure.clef = new Clef("G", -2)
  measure.instrument = new Instrument({ name: "", shortName: "" })
  measure.instrument.measures = [measure]

  return names.map((name, i) =>
    name === "rest"
      ? new Beat({ duration: { base }, rest: {} }, measure)
      : new Beat(
          {
            duration: { base },
            notes: [{ pitch: { step: name[0], octave: Number(name[1]) } }],
            stemDirection: stemDirections[i],
          },
          measure,
        ),
  )
}

const createGraphical = (beam: Beam) => {
  const events = beam.events.map((beat) => (beat.notes ? new GraphicalNoteEvent(beat) : new GraphicalRestEvent(beat)))
  events.forEach((event, i) => event.setX(i * NOTE_DISTANCE))
  const graphicalBeam = GraphicalBeam.create(beam, new Map(beam.events.map((beat, i) => [beat, events[i]])))
  graphicalBeam?.calculateLayout(settings)
  return { graphicalBeam, notes: events as GraphicalNoteEvent[] }
}

const renderPolygons = (graphicalBeam: GraphicalBeam): Point[][] => {
  const drawPolygon = vi.fn()
  graphicalBeam.setY(0)
  graphicalBeam.render({ getColor: () => "black", setColor: vi.fn(), drawPolygon } as unknown as IRenderer, settings)
  return drawPolygon.mock.calls.map(([points]) => points)
}

// vertical distance between the ends of the outer edge, positive = the beam goes up
const getRise = ([[, leftY], [, rightY]]: Point[]) => (leftY - rightY) / unit

describe("GraphicalBeam", () => {
  describe("stem direction", () => {
    it.each([
      [["C4", "C5"], "up"], // C4 is farther from the middle line
      [["A4", "F5"], "down"],
      [["A4", "C5"], "down"], // tie
    ])("%s gets stems %s", (names, direction) => {
      const { notes } = createGraphical(new Beam({ events: createBeats(names) }))
      expect(notes.map((note) => note.stemDirection)).toEqual([direction, direction])
      expect(notes.every((note) => note.flagGlyph === undefined)).toBe(true)
    })

    it("uses the forced direction for all the notes", () => {
      const { notes } = createGraphical(new Beam({ events: createBeats(["C4", "D4"], "eighth", [undefined, "down"]) }))
      expect(notes.map((note) => note.stemDirection)).toEqual(["down", "down"])
    })
  })

  describe("slant", () => {
    it.each([
      [["E4", "F4"], 0.5],
      [["F4", "E4"], -0.5],
      [["C4", "A4"], 1], // capped
      [["C5", "D5"], 0.5], // stems down
      [["E4", "E4"], 0],
      [["E4", "A4", "F4"], 0], // the inner note is closer to the beam than the outer ones
      [["E4", "F4", "G4"], 1],
    ])("%s rises by %d", (names, rise) => {
      const { graphicalBeam } = createGraphical(new Beam({ events: createBeats(names) }))
      expect(getRise(renderPolygons(graphicalBeam!)[0])).toBeCloseTo(rise, 5)
    })
  })

  describe("stems", () => {
    it("reach a flat beam and are not shorter than the standard length", () => {
      const { notes } = createGraphical(new Beam({ events: createBeats(["E4", "A4", "E4"]) }))
      expect(notes.map((note) => note.stemLength)).toEqual([5, 3.5, 5])
    })

    it("are longer when there are more than three beams", () => {
      const events = createBeats(["G4", "G4"], "64th")
      const nest = (levels: number): Beam => new Beam({ events, beams: levels > 1 ? [nest(levels - 1)] : [] })

      expect(createGraphical(nest(3)).notes[0].stemLength).toBeCloseTo(3.5, 5)
      expect(createGraphical(nest(4)).notes[0].stemLength).toBeCloseTo(4.25, 5)
    })
  })

  it("stacks secondary beams towards the noteheads", () => {
    const events = createBeats(["G4", "G4"], "16th")
    const { graphicalBeam } = createGraphical(new Beam({ events, beams: [new Beam({ events })] }))
    const [primary, secondary] = renderPolygons(graphicalBeam!)

    expect((primary[3][1] - primary[0][1]) / unit).toBeCloseTo(0.5, 5)
    expect((secondary[0][1] - primary[3][1]) / unit).toBeCloseTo(0.25, 5)
  })

  it("draws hooks on the requested side, but never outside of the beam", () => {
    const events = createBeats(["G4", "G4", "G4", "G4"], "16th")
    const beams = [
      new Beam({ events: [events[0]], direction: "left" }), // impossible, there is nothing on the left
      new Beam({ events: [events[1]], direction: "left" }),
      new Beam({ events: [events[2]], direction: "right" }),
      new Beam({ events: [events[3]], direction: "auto" }),
    ]
    const { graphicalBeam } = createGraphical(new Beam({ events, beams }))

    expect(graphicalBeam!.segments.slice(1).map(({ hook }) => hook)).toEqual(["right", "left", "right", "left"])
  })

  it("skips rests, and keeps the flag when only one note is left", () => {
    const { graphicalBeam } = createGraphical(new Beam({ events: createBeats(["G4", "rest", "G4"]) }))
    expect(graphicalBeam!.notes).toHaveLength(2)

    const single = createGraphical(new Beam({ events: createBeats(["G4", "rest"]) }))
    expect(single.graphicalBeam).toBeUndefined()
    expect(single.notes[0].flagGlyph).toBeDefined()
  })
})
