import { NumberInput, SegmentedControl, Slider, Stack } from "@mantine/core"
import { CollapsibleGroup } from "../CollapsibleGroup"
import { LayoutMode, useAppearance } from "../../AppearanceProvider"

export const Appearance: React.FC = () => {
  const { layout, setLayout, flowStaffSpace, setFlowStaffSpace, pageStaffSpace, setPageStaffSpace } = useAppearance()

  const isPage = layout === "page"
  const staffSpace = isPage ? pageStaffSpace : flowStaffSpace
  const setStaffSpace = isPage ? setPageStaffSpace : setFlowStaffSpace
  const min = isPage ? 1 : 6
  const max = isPage ? 3 : 24
  const step = isPage ? 0.05 : 0.2
  const unit = isPage ? " mm" : " px"

  const handleNumberChange = (value: string | number) => {
    const num = typeof value === "number" ? value : parseFloat(value)
    if (!Number.isNaN(num) && num >= min && num <= max) {
      setStaffSpace(num)
    }
  }

  return (
    <Stack align="stretch" justify="center" gap="lg">
      <CollapsibleGroup label="Display mode">
        <SegmentedControl
          fullWidth
          value={layout}
          onChange={(value) => setLayout(value as LayoutMode)}
          styles={{
            root: { backgroundColor: "rgba(18, 42, 89, 0.12)" },
            indicator: { backgroundColor: "#ffffff", boxShadow: "0 1px 3px rgba(18, 42, 89, 0.2)" },
          }}
          data={[
            { label: "Flow", value: "flow" },
            { label: "Page", value: "page" },
          ]}
        />
      </CollapsibleGroup>
      <CollapsibleGroup label="Staff space">
        <Stack gap="xs">
          <NumberInput
            value={staffSpace}
            onChange={handleNumberChange}
            min={min}
            max={max}
            step={step}
            decimalScale={isPage ? 2 : 1}
            suffix={unit}
            size="xs"
          />
          <Slider
            value={staffSpace}
            onChange={setStaffSpace}
            min={min}
            max={max}
            step={step}
            label={(value) => `${value}${unit}`}
            styles={{
              track: { "--slider-track-bg": "rgba(18, 42, 89, 0.18)" },
            }}
          />
        </Stack>
      </CollapsibleGroup>
    </Stack>
  )
}
