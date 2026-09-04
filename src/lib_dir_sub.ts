import {readdirSync} from "node:fs"

import {file_path_join} from "./lib_file_path.js"

// Unlike the typed listings below, this keeps symlinks: readdir does not follow them, so a symlink is neither
// a file nor a directory to dirent and would otherwise be dropped.
export function dir_sub_level_1_entry_names(dir: string): Array<string> {
  return readdirSync(dir)
}

export function dir_sub_level_1_file_names(dir: string): Array<string> {
  return readdirSync(dir, {withFileTypes: true})
    .filter((dirent) => dirent.isFile())
    .map((dirent) => dirent.name)
}

export function dir_sub_level_1_file_paths(dir: string): Array<string> {
  return readdirSync(dir, {withFileTypes: true})
    .filter((dirent) => dirent.isFile())
    .map((dirent) => file_path_join(dirent.parentPath, dirent.name))
}

export function dir_sub_level_1_directory_names(dir: string): Array<string> {
  return readdirSync(dir, {withFileTypes: true})
    .filter((dirent) => dirent.isDirectory())
    .map((dirent) => dirent.name)
}

export function dir_sub_level_1_directory_paths(dir: string): Array<string> {
  return readdirSync(dir, {withFileTypes: true})
    .filter((dirent) => dirent.isDirectory())
    .map((dirent) => file_path_join(dirent.parentPath, dirent.name))
}
