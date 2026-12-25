import React, { PropsWithChildren, createContext, useContext, useState } from "react"

export type LayoutMode = "flow" | "page"

export const DEFAULT_FLOW_STAFF_SPACE = 11.2 // px
export const DEFAULT_PAGE_STAFF_SPACE = 1.75 // mm

type AppearanceContextValue = {
  layout: LayoutMode
  setLayout: (layout: LayoutMode) => void
  flowStaffSpace: number
  setFlowStaffSpace: (value: number) => void
  pageStaffSpace: number
  setPageStaffSpace: (value: number) => void
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null)

export const AppearanceProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const [layout, setLayout] = useState<LayoutMode>("flow")
  const [flowStaffSpace, setFlowStaffSpace] = useState<number>(DEFAULT_FLOW_STAFF_SPACE)
  const [pageStaffSpace, setPageStaffSpace] = useState<number>(DEFAULT_PAGE_STAFF_SPACE)

  return (
    <AppearanceContext.Provider
      value={{
        layout,
        setLayout,
        flowStaffSpace,
        setFlowStaffSpace,
        pageStaffSpace,
        setPageStaffSpace,
      }}
    >
      {children}
    </AppearanceContext.Provider>
  )
}

export const useAppearance = () => {
  const context = useContext(AppearanceContext)
  if (!context) throw new Error("No AppearanceContext.Provider found when calling useAppearance.")
  return context
}
