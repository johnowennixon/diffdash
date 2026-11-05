export function stdio_tty_get_available_stdout(): boolean {
  return process.stdout.isTTY
}

export function stdio_tty_get_available_stderr(): boolean {
  return process.stderr.isTTY
}

export function stdio_tty_get_columns_stdout(): number | undefined {
  return process.stdout.columns
}

export function stdio_tty_get_columns_stderr(): number | undefined {
  return process.stderr.columns
}
