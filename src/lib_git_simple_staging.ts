import type {Options, SimpleGit} from "simple-git"

import {EXCLAMATION, QUESTION, SPACE} from "./lib_char_punctuation.js"

// Every index code other than these marks a staged change, including a type change (T) or a copy (C), which are as
// much a part of the next commit as the commoner codes
const GIT_SIMPLE_STAGING_UNSTAGED_INDEX_CODES = [SPACE, QUESTION, EXCLAMATION]

export function git_simple_staging_index_is_staged(index: string): boolean {
  return !GIT_SIMPLE_STAGING_UNSTAGED_INDEX_CODES.includes(index)
}

export async function git_simple_staging_has_staged_changes(git: SimpleGit): Promise<boolean> {
  const status = await git.status()

  return status.files.some((file) => git_simple_staging_index_is_staged(file.index))
}

export async function git_simple_staging_has_unstaged_changes(git: SimpleGit): Promise<boolean> {
  const status = await git.status()

  for (const file of status.files) {
    if (file.working_dir !== SPACE) {
      return true
    }
  }

  return false
}

export async function git_simple_staging_stage_all_changes(git: SimpleGit): Promise<void> {
  await git.add(["--all"])
}

export async function git_simple_staging_get_staged_diffstat(git: SimpleGit): Promise<string> {
  return await git.diff(["--cached", "--stat"])
}

export async function git_simple_staging_get_staged_diff(git: SimpleGit): Promise<string> {
  return await git.diff(["--cached"])
}

export async function git_simple_staging_create_commit({
  git,
  git_message,
  user_name,
  user_email,
  no_verify = false,
}: {
  git: SimpleGit
  git_message: string
  user_name?: string | undefined
  user_email?: string | undefined
  no_verify?: boolean
}): Promise<void> {
  // The -c config overrides must precede the commit subcommand, so build the full argument list
  const args: Array<string> = []

  if (user_name !== undefined) {
    args.push("-c", `user.name=${user_name}`)
  }

  if (user_email !== undefined) {
    args.push("-c", `user.email=${user_email}`)
  }

  args.push("commit", "-m", git_message)

  if (no_verify) {
    args.push("--no-verify")
  }

  await git.raw(args)
}

export async function git_simple_staging_push_to_remote({
  git,
  no_verify = false,
  force = false,
}: {
  git: SimpleGit
  no_verify?: boolean
  force?: boolean
}): Promise<void> {
  const options: Options = {}

  options["--follow-tags"] = null

  if (no_verify) {
    options["--no-verify"] = null
  }
  if (force) {
    options["--force"] = null
  }

  await git.push(options)
}
