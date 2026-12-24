import { GlobalBeat } from "../model/GlobalBeat"
import { GraphicalNoteEvent } from "./GraphicalNoteEvent"
import { GraphicalRestEvent } from "./GraphicalRestEvent"

export class GraphicalGlobalBeat {
  readonly globalBeat: GlobalBeat

  beats: (GraphicalNoteEvent | GraphicalRestEvent)[] = []
  offsetLeft: number = 0
  offsetRight: number = 0
  contentXInSpaces: number = 0
  x: number = 0 // relative to the start of the row, set in the layout phase

  constructor(globalBeat: GlobalBeat) {
    this.globalBeat = globalBeat
  }

  setOffsets(offsetLeft: number, offsetRight: number) {
    this.offsetLeft = offsetLeft
    this.offsetRight = offsetRight
  }
}
