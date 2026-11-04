import ansis from "ansis"

export type AnsiColourizer = (message: string) => string

export const ansi_normal: AnsiColourizer = (message: string): string => message

export const ansi_dim: AnsiColourizer = (message: string): string => ansis.dim(message)
export const ansi_bold: AnsiColourizer = (message: string): string => ansis.bold(message)
export const ansi_italic: AnsiColourizer = (message: string): string => ansis.italic(message)

export const ansi_red: AnsiColourizer = (message: string): string => ansis.redBright(message)
export const ansi_yellow: AnsiColourizer = (message: string): string => ansis.yellowBright(message)
export const ansi_green: AnsiColourizer = (message: string): string => ansis.greenBright(message)
export const ansi_cyan: AnsiColourizer = (message: string): string => ansis.cyanBright(message)
export const ansi_blue: AnsiColourizer = (message: string): string => ansis.blueBright(message)
export const ansi_magenta: AnsiColourizer = (message: string): string => ansis.magentaBright(message)
export const ansi_grey: AnsiColourizer = (message: string): string => ansis.gray(message)

// The basic sixteen colours have no orange, so this is the 256-colour palette’s, which needs no truecolour support
export const ansi_orange: AnsiColourizer = (message: string): string => ansis.fg(208)(message)

export function ansi_boolean(bool: boolean): AnsiColourizer {
  return bool ? ansi_green : ansi_red
}

// Delegated rather than hand-rolled: a pattern that only knows about sequences ending in “m” runs on
// past a cursor code such as a clear-line, to the next “m” anywhere in the line, eating the visible
// text in between and making the string measure short. Ansis knows the whole escape grammar.
export function ansi_strip(text: string): string {
  return ansis.strip(text)
}
