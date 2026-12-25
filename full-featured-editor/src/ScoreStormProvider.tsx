import { MantineTheme, useMantineTheme } from "@mantine/core"
import ScoreStorm from "@score-storm/core"
import React, { PropsWithChildren } from "react"
import { createContext } from "react"
import { UseSSParams, useSS } from "./hooks"
import { InstrumentType, TimeSignature } from "@score-storm/core"

type ScoreStormContextValue = { scoreStorm: ScoreStorm; numberOfMeasures: number }
export const ScoreStormContext = createContext<ScoreStormContextValue>({} as ScoreStormContextValue)

const getDefaultParams = (theme: MantineTheme): UseSSParams => ({
  ssOptions: {
    editor: { enable: true, styles: { hoverColor: theme.colors.blue[3], selectColor: theme.colors.blue[6] } },
    // debug: {
    //   bBoxes: true,
    // },
  },
  quickScoreOptions: {
    numberOfMeasures: 1,
    timeSignature: new TimeSignature(4, 4),
    instruments: [InstrumentType.PIANO, InstrumentType.PIANO],
  },
})

export const ScoreStormProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const theme = useMantineTheme()

  const { ss, initialized, numberOfMeasures } = useSS(getDefaultParams(theme))

  if (!initialized) {
    return null
  }

  return (
    <ScoreStormContext.Provider value={{ scoreStorm: ss, numberOfMeasures }}>{children}</ScoreStormContext.Provider>
  )
}
