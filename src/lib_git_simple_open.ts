import {CheckRepoActions, type SimpleGit, simpleGit} from "simple-git"

import {abort_with_error} from "./lib_abort.js"
import {file_path_absolute} from "./lib_file_path.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"

export type {SimpleGit} from "simple-git"

export async function git_simple_open_check_not_bare(git: SimpleGit): Promise<void> {
  const is_bare_repository = await git.checkIsRepo(CheckRepoActions.BARE)

  if (is_bare_repository) {
    abort_with_error("Cannot operate on a bare repository")
  }
}

export async function git_simple_open_git_repo(repo_path: string = process.cwd()): Promise<SimpleGit> {
  const resolved_path = file_path_absolute(repo_path)

  const git = simpleGit(resolved_path, {unsafe: {allowUnsafeEditor: true}})

  const is_in_tree = await git.checkIsRepo(CheckRepoActions.IN_TREE)

  if (!is_in_tree) {
    // A bare repository is a repository, so report that rather than claiming this is not a repository at all
    await git_simple_open_check_not_bare(git)

    abort_with_error(`The directory ${qss(resolved_path)} is not in a git repository`)
  }

  return git
}

export async function git_simple_open_check_no_conflicts(git: SimpleGit): Promise<void> {
  const status = await git.status()

  if (status.conflicted.length > 0) {
    abort_with_error("Cannot operate on a repository with conflicts")
  }
}
