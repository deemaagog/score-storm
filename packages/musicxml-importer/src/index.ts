import { getMNXScore, getScoreFromMusicXml } from "mnxconverter"
import { GlobalMeasure, Score, TimeSignature, KeySignature, Beat, Clef, Instrument, Measure } from "@score-storm/core"

export const fromMusicXML = (xml: string): Score => {
  const mnxScore = getMNXScore(getScoreFromMusicXml(xml))

  console.log("mnxScore", mnxScore)
  const score = new Score()

  for (let i = 0; i < mnxScore.parts.length; i++) {
    const part = mnxScore.parts[i]
    const instrument = new Instrument({ name: part.name || "", shortName: part["short-name"] || "" })
    instrument.score = score
    instrument.index = i
    for (let m = 0; m < part.measures!.length; m++) {
      const mnxMeasure = part.measures![m]
      const measure = new Measure()
      instrument.measures.push(measure)
      measure.instrument = instrument
      measure.index = m
      measure.events = []
      // TODO: clef changes

      if (mnxMeasure.clefs?.length && !mnxMeasure.clefs[0].position) {
        // the line of the clef is "staffPosition" in MNX; mnxconverter >= 1.2 uses that name instead of "position"
        const { sign, staffPosition } = mnxMeasure.clefs[0].clef
        measure.clef = new Clef(sign, staffPosition)
      }

      const firstVoice = mnxMeasure.sequences[0]

      for (const event of firstVoice.content) {
        // the MNX "type" of an event is optional, and mnxconverter >= 1.2 leaves it out
        if (event.type === undefined || event.type === "event") {
          // core only needs to know that the beat is a rest; the converter's rest object carries nothing it uses
          const beat = new Beat({ ...event, rest: event.rest && {}, stemDirection: event.stemDirection }, measure)
          measure.events.push(beat)
        } else {
          throw new Error(`Event type ${event.type} is not supported`)
        }
      }
    }
    score.instruments.push(instrument)
  }

  for (let i = 0; i < mnxScore.global.measures.length; i++) {
    const mnxGlobalMeasure = mnxScore.global.measures[i]
    const globalMeasure = new GlobalMeasure()
    globalMeasure.index = i
    globalMeasure.score = score
    if (mnxGlobalMeasure.key) {
      globalMeasure.key = new KeySignature(Number(mnxGlobalMeasure.key.fifths))
    }
    if (mnxGlobalMeasure.time) {
      globalMeasure.time = new TimeSignature(mnxGlobalMeasure.time.count, mnxGlobalMeasure.time.unit)
    }
    score.globalMeasures.push(globalMeasure)
    globalMeasure.createGlobalBeats()
  }

  return score
}
