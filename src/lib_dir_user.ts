import {env_get_substitute} from "./lib_env.js"
import {file_path_join} from "./lib_file_path.js"

export const HOME = env_get_substitute("HOME", "/home/user")

export function dir_user_sub(name: string): string {
  return file_path_join(HOME, name)
}
