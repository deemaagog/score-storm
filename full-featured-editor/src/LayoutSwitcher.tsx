import { IconSeparatorHorizontal, IconFile } from "@tabler/icons-react"
import { ActionIcon, Group } from "@mantine/core"

export type LayoutMode = "flow" | "page"

type LayoutSwitcherProps = {
  layout: LayoutMode
  onChange: (layout: LayoutMode) => void
}

const LayoutSwitcher = ({ layout, onChange }: LayoutSwitcherProps) => {
  return (
    <Group>
      <ActionIcon
        variant="transparent"
        aria-label="Flow layout"
        onClick={() => onChange("flow")}
        bg={"rgba(255,255,255, 0.22)"}
        color="white"
        disabled={layout === "flow"}
      >
        <IconSeparatorHorizontal style={{ zIndex: 1000 }} role="button" cursor={"pointer"} />
      </ActionIcon>
      <ActionIcon
        variant="transparent"
        aria-label="Page layout"
        onClick={() => onChange("page")}
        bg={"rgba(255,255,255, 0.22)"}
        disabled={layout === "page"}
        color="white"
      >
        <IconFile style={{ zIndex: 1000 }} role="button" cursor={"pointer"} />
      </ActionIcon>
    </Group>
  )
}

export default LayoutSwitcher
