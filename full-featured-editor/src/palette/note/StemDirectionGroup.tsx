import { useContext } from "react"
import { Group } from "@mantine/core"
import { IconArrowDown, IconArrowUp, IconArrowsUpDown } from "@tabler/icons-react"
import { ChangeStemDirectionCommand, GraphicalNoteEvent, type StemDirection } from "@score-storm/core"
import { SelectionContext } from "../../SelectionProvider"
import { ScoreStormContext } from "../../ScoreStormProvider"
import { ActionButton } from "../ActionButton"

export const StemDirectionGroup: React.FC = () => {
  const { selectedObject } = useContext(SelectionContext)
  const { scoreStorm } = useContext(ScoreStormContext)

  const handleSetStemDirection = (direction?: StemDirection) => {
    const beat = (selectedObject as GraphicalNoteEvent).noteEvent
    scoreStorm.executeCommand(new ChangeStemDirectionCommand({ beat, direction }))
    scoreStorm.render()
  }

  const isNoteSelected = selectedObject instanceof GraphicalNoteEvent
  const stemDirection = isNoteSelected ? selectedObject.noteEvent.stemDirection : undefined

  return (
    <Group>
      <ActionButton
        Icon={IconArrowUp}
        disabled={!isNoteSelected}
        active={isNoteSelected && stemDirection === "up"}
        tooltip="Stem up"
        onClick={() => handleSetStemDirection("up")}
      />
      <ActionButton
        Icon={IconArrowDown}
        disabled={!isNoteSelected}
        active={isNoteSelected && stemDirection === "down"}
        tooltip="Stem down"
        onClick={() => handleSetStemDirection("down")}
      />
      <ActionButton
        Icon={IconArrowsUpDown}
        disabled={!isNoteSelected}
        active={isNoteSelected && stemDirection === undefined}
        tooltip="Auto stem direction"
        onClick={() => handleSetStemDirection(undefined)}
      />
    </Group>
  )
}
