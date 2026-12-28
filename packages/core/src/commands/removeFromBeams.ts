import { Beam } from "../model/Beam"
import { Beat } from "../model/Beat"

/**
 * Returns new beams with the beat taken out. The beats before and after it stay beamed if there are at least two
 * notes on the same side. The original beams are not modified, so they can be restored on undo.
 */
export const removeFromBeams = (beams: Beam[], beat: Beat): Beam[] =>
  beams.flatMap((beam) => {
    const index = beam.events.indexOf(beat)
    if (index === -1) {
      return [beam]
    }
    return [beam.events.slice(0, index), beam.events.slice(index + 1)].flatMap((side) => trim(beam, side))
  })

/** Returns the part of the beam over one side of the removed beat, or nothing if there is nothing to connect */
const trim = (beam: Beam, side: Beat[]): Beam[] => {
  const noteIndexes = side.flatMap((beat, i) => (beat.notes?.length ? [i] : []))
  if (noteIndexes.length < 2) {
    return []
  }
  // a beam should not start or end with a rest after the split
  const events = side.slice(noteIndexes[0], noteIndexes[noteIndexes.length - 1] + 1)
  return [restrict(beam, events)!]
}

const restrict = (beam: Beam, allowed: Beat[]): Beam | undefined => {
  const events = beam.events.filter((event) => allowed.includes(event))
  if (!events.length) {
    return
  }
  return new Beam({
    events,
    beams: beam.beams.flatMap((child) => restrict(child, allowed) ?? []),
    direction: beam.direction,
  })
}
