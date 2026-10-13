export function dir_work_get(): string {
  return process.cwd()
}

export function dir_work_set(directory: string): void {
  process.chdir(directory)
}
