import { GlobalMeasure } from "."
import { Beam } from "./Beam"
import { Beat } from "./Beat"
import { Clef } from "./Clef"
import { Instrument } from "./Instrument"
import { KeySignature } from "./KeySignature"

export class Measure {
  readonly uid = crypto.randomUUID()
  clef?: Clef
  events!: Beat[]
  beams: Beam[] = []
  instrument!: Instrument
  index!: number

  getCurrentClef(): Clef {
    // TODO: account for clef changes
    return this.instrument.measures[0].clef!
  }

  getCurrentKeySignature(): KeySignature | undefined {
    return this.instrument.score.getMeasureKeySignature(this.index)
  }

  getGlobalMeasure(): GlobalMeasure {
    return this.instrument.score.globalMeasures[this.index]
  }
}
