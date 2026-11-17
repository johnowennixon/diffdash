import fs from "node:fs"

export type FileSyncSymlinkKind = "dir" | "file" | "junction"

export type FileSyncCopyOptions = {
  source_path: string
  target_path: string
  dereference?: boolean
  force?: boolean
  preserve_timestamps?: boolean
  recursive?: boolean
  verbatim_symlinks?: boolean
}

export function file_sync_make_dir(dir_path: string): void {
  fs.mkdirSync(dir_path, {mode: 0o775, recursive: true})
}

export function file_sync_remove_file(file_path: string): void {
  fs.rmSync(file_path, {force: true})
}

export function file_sync_remove_dir(dir_path: string): void {
  fs.rmSync(dir_path, {force: true, recursive: true})
}

// Unlike file_sync_remove_dir, this throws rather than delete a directory that still holds anything
export function file_sync_remove_dir_empty(dir_path: string): void {
  fs.rmdirSync(dir_path)
}

export function file_sync_make_symlink({
  target,
  link_path,
  kind,
}: {
  target: string
  link_path: string
  kind: FileSyncSymlinkKind
}): void {
  fs.symlinkSync(target, link_path, kind)
}

export function file_sync_readlink(file_path: string): string {
  return fs.readlinkSync(file_path)
}

export function file_sync_realpath(file_path: string): string {
  return fs.realpathSync(file_path)
}

export function file_sync_rename({old_path, new_path}: {old_path: string; new_path: string}): void {
  fs.renameSync(old_path, new_path)
}

export function file_sync_chmod({file_path, mode}: {file_path: string; mode: number}): void {
  fs.chmodSync(file_path, mode)
}

export function file_sync_stat_mode(file_path: string): number {
  // The modulo drops the file-type bits, keeping only the permission bits (bitwise operators are linted against)
  return fs.statSync(file_path).mode % 0o1_0000
}

export function file_sync_copy({
  source_path,
  target_path,
  dereference = false,
  force = false,
  preserve_timestamps = false,
  recursive = false,
  verbatim_symlinks = false,
}: FileSyncCopyOptions): void {
  // Without verbatim_symlinks, a relative symlink inside the copy is rewritten as an absolute path into the source
  fs.cpSync(source_path, target_path, {
    dereference,
    force,
    preserveTimestamps: preserve_timestamps,
    recursive,
    verbatimSymlinks: verbatim_symlinks,
  })
}
