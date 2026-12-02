import { Group } from "@mantine/core"
import {
  ChangeKeySignatureCommand,
  GraphicalKeySignature,
  GraphicalNoteEvent,
  GraphicalRestEvent,
  IGraphical,
  Measure,
} from "@score-storm/core"
import { useContext } from "react"
import { ScoreStormContext } from "../../ScoreStormProvider"
import { SelectionContext } from "../../SelectionProvider"
import { ActionButton, CustomIconProps } from "../ActionButton"
import { KeySignatureIcon } from "../icons/KeySignature"

const KEY_SIGNATURES = [
  { fifths: -7, label: "C♭" },
  { fifths: -6, label: "G♭" },
  { fifths: -5, label: "D♭" },
  { fifths: -4, label: "A♭" },
  { fifths: -3, label: "E♭" },
  { fifths: -2, label: "B♭" },
  { fifths: -1, label: "F" },
  { fifths: 0, label: "C" },
  { fifths: 1, label: "G" },
  { fifths: 2, label: "D" },
  { fifths: 3, label: "A" },
  { fifths: 4, label: "E" },
  { fifths: 5, label: "B" },
  { fifths: 6, label: "F♯" },
  { fifths: 7, label: "C♯" },
].map(({ fifths, label }) => ({
  fifths,
  label,
  // Bound once at module level so the button keeps a stable component identity.
  Icon: (props: CustomIconProps) => <KeySignatureIcon fifths={fifths} {...props} />,
}))

// A key signature is only drawn when it has accidentals, so C major has nothing to click.
// Selecting any beat gives us the measure the key should start at.
const getTargetMeasure = (selectedObject: IGraphical | null): Measure | null => {
  if (selectedObject instanceof GraphicalKeySignature) {
    return selectedObject.measure
  }
  if (selectedObject instanceof GraphicalNoteEvent || selectedObject instanceof GraphicalRestEvent) {
    return selectedObject.noteEvent.measure
  }
  return null
}

export const KeySignatureGroup = () => {
  const { scoreStorm } = useContext(ScoreStormContext)
  const { selectedObject } = useContext(SelectionContext)

  const targetMeasure = getTargetMeasure(selectedObject)
  const currentFifths = targetMeasure ? (targetMeasure.getCurrentKeySignature()?.fifths ?? 0) : undefined

  const handleChange = (fifths: number) => {
    if (!targetMeasure || fifths === currentFifths) {
      return
    }

    scoreStorm.executeCommand(new ChangeKeySignatureCommand({ measure: targetMeasure, fifths }))
    scoreStorm.render()
  }

  return (
    <Group>
      {KEY_SIGNATURES.map(({ fifths, label, Icon }) => (
        <ActionButton
          key={fifths}
          Icon={Icon}
          disabled={!targetMeasure}
          active={currentFifths === fifths}
          onClick={() => handleChange(fifths)}
          tooltip={`${label} major`}
          ariaLabel={`${label} major key signature`}
        />
      ))}
    </Group>
  )
}
