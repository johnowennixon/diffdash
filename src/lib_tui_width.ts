import {ansi_strip} from "./lib_ansi.js"
import {ELLIPSIS, SPACE} from "./lib_char_punctuation.js"
import {tui_repeat_spaces} from "./lib_tui_repeat.js"

const SEGMENTER = new Intl.Segmenter(undefined, {granularity: "grapheme"})

const WIDE_PATTERN = new RegExp(
  [
    // Characters that render as emoji by default, like the check mark U+2705.
    String.raw`\p{Emoji_Presentation}`,
    // Regional indicator pairs form flag emoji.
    String.raw`[\u{1F1E6}-\u{1F1FF}]`,
    // The common East Asian Wide and Fullwidth ranges.
    String.raw`[\u{1100}-\u{115F}\u{2E80}-\u{303E}\u{3041}-\u{33FF}\u{3400}-\u{4DBF}\u{4E00}-\u{9FFF}\u{A000}-\u{A4CF}\u{AC00}-\u{D7A3}\u{F900}-\u{FAFF}\u{FE30}-\u{FE4F}\u{FF01}-\u{FF60}\u{FFE0}-\u{FFE6}\u{20000}-\u{2FFFD}\u{30000}-\u{3FFFD}]`,
  ].join("|"),
  "u",
)

// A grapheme cluster is the unit a terminal renders, so width is judged per cluster rather than
// per code unit: combining marks add nothing and any wide member makes the whole cluster wide.
//
// The U+FE0F emoji variation selector deliberately adds nothing. Terminals advance the cursor by
// wcwidth, which ignores it, so PENCIL plus U+FE0F (✏️) advances one column even though the font
// may paint a two-column emoji glyph that visually spills over the following cell. Layout must
// follow the cursor rather than the glyph: counting the spill as a column would misplace every
// later character on the line, while the overdraw itself is a per-terminal font artifact this
// code can do nothing about.
function tui_width_grapheme(grapheme: string): number {
  return WIDE_PATTERN.test(grapheme) ? 2 : 1
}

export function tui_width_columns(text: string): number {
  let columns = 0

  const graphemes = SEGMENTER.segment(ansi_strip(text))

  for (const {segment} of graphemes) {
    columns += tui_width_grapheme(segment)
  }

  return columns
}

// A column-counting version of tui_truncate_ellipsis for text that can hold emoji or other wide
// characters. Expects plain (uncoloured) text, since cutting a string with ANSI codes in it can
// split an escape sequence.
export function tui_width_truncate_ellipsis({
  width,
  text,
  truncate = true,
}: {
  width: number | undefined
  text: string
  truncate?: boolean
}): string {
  if (width === undefined || !truncate) {
    return text.slice()
  }

  if (tui_width_columns(text) <= width) {
    return text.slice()
  }

  // The suffix needs two columns of its own, so a narrower budget can hold nothing but the ellipsis
  const suffix = SPACE + ELLIPSIS

  if (width < suffix.length) {
    return ELLIPSIS.slice(0, width)
  }

  const budget = width - suffix.length

  let kept = ""
  let columns = 0

  for (const {segment} of SEGMENTER.segment(text)) {
    const segment_columns = tui_width_grapheme(segment)

    if (columns + segment_columns > budget) {
      break
    }

    kept += segment
    columns += segment_columns
  }

  const kept_trimmed = kept.trimEnd()

  // The cut can leave a spare column when the next cluster is two columns wide, so the result is
  // padded to exactly the requested width and every truncated line ends its ellipsis on the same
  // column.
  const padding = budget - tui_width_columns(kept_trimmed)

  return kept_trimmed + tui_repeat_spaces(padding) + suffix
}
