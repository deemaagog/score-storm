import { useContext } from "react"
import { Group } from "@mantine/core"
import { IconLink, IconUnlink } from "@tabler/icons-react"
import { BeamWithNextCommand, GraphicalNoteEvent, UnbeamCommand, type ICommand } from "@score-storm/core"
import { SelectionContext } from "../../SelectionProvider"
import { ScoreStormContext } from "../../ScoreStormProvider"
import { ActionButton } from "../ActionButton"

export const BeamGroup: React.FC = () => {
  const { selectedObject } = useContext(SelectionContext)
  const { scoreStorm } = useContext(ScoreStormContext)

  const beat = selectedObject instanceof GraphicalNoteEvent ? selectedObject.noteEvent : undefined

  const execute = (command: ICommand) => {
    scoreStorm.executeCommand(command)
    scoreStorm.render()
  }

  return (
    <Group>
      <ActionButton
        Icon={IconLink}
        disabled={!beat || !BeamWithNextCommand.canExecute(beat)}
        tooltip="Beam with next"
        ariaLabel="Beam with next"
        onClick={() => execute(new BeamWithNextCommand({ beat: beat! }))}
      />
      <ActionButton
        Icon={IconUnlink}
        disabled={!beat || !UnbeamCommand.canExecute(beat)}
        tooltip="Unbeam"
        ariaLabel="Unbeam"
        onClick={() => execute(new UnbeamCommand({ beat: beat! }))}
      />
    </Group>
  )
}
