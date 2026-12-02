import { Glyph } from "../../interfaces"

export const Flag8thUp: Glyph = {
  symbol: "U+E240",
  smuflName: "flag8thUp",
  advancedWidth: 1.056,
  bBoxes: { bBoxNE: [1.056, 0.03521239682756091], bBoxSW: [0, -3.240768470618394] },
}

export const Flag16thUp: Glyph = {
  symbol: "U+E242",
  smuflName: "flag16thUp",
  advancedWidth: 1.116,
  bBoxes: { bBoxNE: [1.116, 0.008], bBoxSW: [0, -3.252] },
}

export const Flag32ndUp: Glyph = {
  symbol: "U+E244",
  smuflName: "flag32ndhUp",
  advancedWidth: 1.048,
  bBoxes: { bBoxNE: [1.044, 0.596], bBoxSW: [0, -3.248] },
}

export const Flag64thUp: Glyph = {
  symbol: "U+E246",
  smuflName: "flag64thUp",
  advancedWidth: 1.048,
  bBoxes: { bBoxNE: [1.044, 1.387108], bBoxSW: [0, -3.248] },
}

// Down flags hang on stem-down notes: the glyph origin is the end (bottom) of the stem
// and the flag itself extends upwards from it.
export const Flag8thDown: Glyph = {
  symbol: "U+E241",
  smuflName: "flag8thDown",
  advancedWidth: 1.224,
  bBoxes: { bBoxNE: [1.224, 3.232], bBoxSW: [0, -0.056] },
}

export const Flag16thDown: Glyph = {
  symbol: "U+E243",
  smuflName: "flag16thDown",
  advancedWidth: 1.168,
  bBoxes: { bBoxNE: [1.1638, 3.249], bBoxSW: [0, -0.036] },
}

export const Flag32ndDown: Glyph = {
  symbol: "U+E245",
  smuflName: "flag32ndDown",
  advancedWidth: 1.096,
  bBoxes: { bBoxNE: [1.0924, 3.248], bBoxSW: [0, -0.688] },
}

export const Flag64thDown: Glyph = {
  symbol: "U+E247",
  smuflName: "flag64thDown",
  advancedWidth: 1.1,
  bBoxes: { bBoxNE: [1.0924, 3.248], bBoxSW: [0, -1.504] },
}
