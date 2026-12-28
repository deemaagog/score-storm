import { Beat } from "./Beat"

export type BeamHookDirection = "left" | "right" | "auto"

/**
 * A beam, structured like the MNX "beam" object. The top level beam is the primary one, nested beams are the
 * secondary ones (16ths, 32nds, etc.). A nested beam with a single event is a hook (partial beam).
 */
export class Beam {
  readonly uid = crypto.randomUUID()
  events: Beat[]
  beams: Beam[]
  /** Side of the stem the hook points to, makes sense only for hooks */
  direction?: BeamHookDirection

  constructor({ events, beams = [], direction }: { events: Beat[]; beams?: Beam[]; direction?: BeamHookDirection }) {
    this.events = events
    this.beams = beams
    this.direction = direction
  }
}
