import { Stack } from "@mantine/core"
import { CollapsibleGroup } from "../CollapsibleGroup"
import { ClefGroup } from "./ClefGroup"
import { KeySignatureGroup } from "./KeySignatureGroup"
import { ManagementGroup } from "./ManagementGroup"

export const Measure: React.FC = () => {
  return (
    <Stack align="stretch" justify="center" gap="lg">
      <CollapsibleGroup label="Management">
        <ManagementGroup />
      </CollapsibleGroup>
      <CollapsibleGroup label="Clef">
        <ClefGroup />
      </CollapsibleGroup>
      <CollapsibleGroup label="Key signature">
        <KeySignatureGroup />
      </CollapsibleGroup>
    </Stack>
  )
}
