import { rem } from "@mantine/core"
import { CustomIconProps } from "../ActionButton"

const VIEWBOX = 24
const STAVE_SPACE = 2.5
const MIDDLE_LINE_Y = VIEWBOX / 2
const STAFF_PADDING = 1.2
const STAFF_LINES = [-2, -1, 0, 1, 2]

// Offsets from the middle staff line in stave spaces, negative being upwards.
// Mirrors the treble clef ordering in GraphicalKeySignature.
const SHARP_SHIFTS = [-2, -0.5, -2.5, -1, 0.5, -1.5, 0]
const FLAT_SHIFTS = [0, -1.5, 0.5, -1, 1, -0.5, 1.5]

// Advance per accidental, in stave spaces. Wide enough that seven of them still
// clear the staff edges.
const SHARP_ADVANCE = 1.12
const FLAT_ADVANCE = 0.92

// Half the gap between the sharp's two vertical strokes.
const SHARP_HALF_GAP = 0.26

// Accidentals are described in stave spaces around their staff position, so the same
// shape can be stamped at any pitch without the stroke scaling along with it.
const from = (origin: number, value: number) => Number((origin + value * STAVE_SPACE).toFixed(2))

const sharpPath = (cx: number, cy: number) => {
  const x = (value: number) => from(cx, value)
  const y = (value: number) => from(cy, value)
  const bar = SHARP_HALF_GAP * 2.1
  return [
    `M ${x(-SHARP_HALF_GAP)} ${y(-0.82)} L ${x(-SHARP_HALF_GAP)} ${y(1)}`,
    `M ${x(SHARP_HALF_GAP)} ${y(-1)} L ${x(SHARP_HALF_GAP)} ${y(0.82)}`,
    `M ${x(-bar)} ${y(-0.14)} L ${x(bar)} ${y(-0.4)}`,
    `M ${x(-bar)} ${y(0.46)} L ${x(bar)} ${y(0.2)}`,
  ].join(" ")
}

const flatPath = (cx: number, cy: number) => {
  const x = (value: number) => from(cx, value)
  const y = (value: number) => from(cy, value)
  return [
    `M ${x(-0.16)} ${y(-1.85)} L ${x(-0.16)} ${y(0.62)}`,
    `C ${x(0.7)} ${y(0.24)} ${x(0.72)} ${y(-0.28)} ${x(-0.16)} ${y(-0.46)}`,
  ].join(" ")
}

const accidentalPaths = (fifths: number) => {
  const count = Math.abs(fifths)
  const isSharp = fifths > 0
  const shifts = isSharp ? SHARP_SHIFTS : FLAT_SHIFTS
  const advance = (isSharp ? SHARP_ADVANCE : FLAT_ADVANCE) * STAVE_SPACE
  const firstX = (VIEWBOX - count * advance + advance) / 2

  return Array.from({ length: count }, (_, index) =>
    (isSharp ? sharpPath : flatPath)(firstX + index * advance, MIDDLE_LINE_Y + shifts[index] * STAVE_SPACE),
  )
}

// There are only 15 possible keys, so the geometry is built once per key and reused.
const pathCache = new Map<number, string[]>()

const getAccidentalPaths = (fifths: number) => {
  let paths = pathCache.get(fifths)
  if (!paths) {
    paths = accidentalPaths(fifths)
    pathCache.set(fifths, paths)
  }
  return paths
}

interface KeySignatureIconProps extends CustomIconProps {
  fifths: number
}

/**
 * Draws the key signature the way it is engraved: a bare staff for C major, and the
 * accidentals of the key on their real staff positions for everything else.
 */
export const KeySignatureIcon: React.FC<KeySignatureIconProps> = ({ fifths, size, style, ...others }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
    style={{ width: rem(size), height: rem(size), ...style }}
    {...others}
  >
    {STAFF_LINES.map((line) => {
      const y = MIDDLE_LINE_Y + line * STAVE_SPACE
      return <line key={line} x1={STAFF_PADDING} y1={y} x2={VIEWBOX - STAFF_PADDING} y2={y} strokeWidth={0.45} />
    })}
    {getAccidentalPaths(fifths).map((d) => (
      <path key={d} d={d} strokeWidth={0.62} />
    ))}
  </svg>
)
