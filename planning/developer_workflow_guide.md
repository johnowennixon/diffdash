# Developer Workflow Guide for TypeScript

## Installing software

* Do not install a completely new NPM package yourself - ask for this to be done for you.
* An NPM package that jet or one of its subsets already depends on may be installed without asking. Use the exact version already in use there, for example with `jn_node_dependency.js --do-add <package>@<version>`.
* Under no circumstances should you install system packages yourself - if you want this done then we can discuss it.

## Library Usage

* Prefer to use available libraries rather than writing code.
* Prefer to use libraries that are locally available rather than importing external libraries.

## Maintenance commands

* To lint the code, execute `bun run lint`. This does not include ESLint. ESLint is very slow (over 2 minutes), so run `bun run lint:eslint` extremely sparingly: only when an ESLint-specific problem is likely, and never for minor changes or refactors. When you do run it, redirect its output to a file and then process that file rather than reading it inline. ESLint is only available in the `jet` repo.
* To run the unit tests, execute `bun run test:bun` (Bun runs the specs under `test/`).
* To lint, build and unit test in one step, execute `bun run test`.
* To fix formatting issues in source code, execute `bun run fix:biome`.
* To fix formatting issues in markdown documents, execute `bun run fix:markdownlint`.

## Unit tests

* Tests live under `test/`, one file per module, named after the module with a `.test.ts` suffix, and import the runner from `#test-harness` rather than from `bun:test` directly.
* A check on the whole repository rather than on one module, such as `repo_source_scan.test.ts`, goes in a file named after no module. `jn_imports.js` treats a test named after a module as part of that module, so pruning an unused library also prunes its test, while a test named after no module is kept and keeps every library it imports.
* A helper module shared by several test files is named `fixture_<topic>.ts`, and its exports carry the full `fixture_<topic>_` prefix. It takes a plain `.ts` name and never `.test.ts`, because Vitest fails a matched file that holds no test suite, and the suffix would mark it as the tests of a module that does not exist.
* A test run must print nothing but the runner’s own summary. Any line that reaches the terminal during the run is a leak to be fixed, not noise to be tolerated, because a passing run has to be visibly a passing run.
* Code under test that reports through `lib_tell` will print unless the test silences it. Silence exactly the functions the code triggers by spying on the module namespace with `tell_nowhere` as the implementation, set up in `beforeAll` and restored in `afterAll`:

  ```ts
  import * as tell from "../src/lib_tell.js"

  const warn = spyOn(tell, "tell_warning").mockImplementation(tell.tell_nowhere)
  ```

  `lib_docbot_clean.test.ts` is the worked example. Spy on the namespace import, not on a named import, because a named import is a binding the spy can not replace.
* A test that wants to assert on a message uses the same spy and reads its recorded calls, rather than letting the line reach the terminal and checking it by eye.
* A library that reports through `lib_tell` is the caller’s business to silence; do not add a quiet flag to the library for the sake of its tests.
* Code that ends the process through `lib_okay` or `lib_dry_run` can still be tested. Spy on `lib_abort`’s `abort_exit` and give it an implementation that throws a sentinel error carrying the exit code, then catch that error and assert on the code. Both libraries keep their state for the life of the process. `test:bun` runs with `--parallel`, which Bun’s help says gives each test file a fresh global and module registry. Vitest and a plain `bun test` still run every file in one process, so write tests that survive sharing it. `lib_dry_run`’s pending count can be left raised by another file, so clear it with `dry_run_pending_clear` before each test, or a clean run exits as a preview. `lib_okay`’s failed flag has no reset, so within one test file the clean run must come before any failing one. `lib_node_tools_core.test.ts` is the worked example. Code under test that calls `okay_failed` itself raises the flag for every later test file in the process, so a later file’s clean run then exits as failed. Spy on `lib_okay`’s `okay_failed` with a no-op implementation and assert on its calls, as `lib_revisionist_stats.test.ts` does.
* Code that stops through `abort_with_error` or `abort_with_warning` writes its message to stderr before it calls `abort_exit`, so spying on `abort_exit` alone still leaks that line into the run. Spy on the abort function itself, with an implementation that throws a sentinel error, and assert on the throw. `lib_repo_tools.test.ts` is the worked example.

## Docbot documentation

We automatically maintain a paragraph of Markdown documentation about each source file in the `docbot/src` directory.
Do not edit files under `docbot` yourself - always either delete them and/or change them using Docbot.
After adding/deleting any program or library file in `src`, run `docbot` to see what needs changing.
You can then execute `docbot` with other options to generate missing documentation or to prune unneeded documentation.
Docbot does not read the source file alone: its prompt has the model read up to four of the files it imports.
So a claim that the source file does not support alone may describe a feature of one of its imports rather than being invented.
For example, a program’s paragraph once said it “reports success unless that note is turned off”, which is true only because `lib_tell` lets `TELL_OKAY` suppress the final “Okay”.
Read the newly generated paragraph before committing it.
If it is factually wrong, delete it and regenerate it with a different `--llm-model`, rather than editing it.
If you significantly alter a program or library file in `src`, delete the markdown file and re-generate with Docbot.
Do not just delete and re-generate the markdown after every edit - only if you assess the current documentation as stale.
Size is not the test of staleness. A change that reverses or alters a behaviour the paragraph states, such as an order of precedence, makes it stale however small the diff, so read a module’s paragraph after changing what the module does.
These paragraphs of documentation will be assembled into `planning/source_files.md` and then on to `CLAUDE.md` and `AGENTS.md` etc. by running `jn_agent_repo.js --do-build-memory` - do not update these files yourself.
If you alter any documentation, please mention this in your summary.

## Git Usage

* Commit to Git liberally. Always lint, build, and verify your changes first, if possible.
* Do not use the `git` binary to commit Git changes - use `diffdash` instead. Always load the /my-diffdash skill before doing this for further instructions.

## Worktrees

A coding agent session is often isolated in a worktree under `.claude/worktrees/<name>`, made by its harness, on its own branch, while `master` stays checked out in the main checkout. The subsections below describe that kind.

A worktree the agent makes itself at the user’s request, under `.worktrees/<name>`, from a session started in the main checkout, is different. The session is not confined to it, so after pushing it can pull the main checkout itself, rebuild memory there, and run the subset sync. The push procedure below still applies to it.

### Knowing which branch you are on

If you are in a worktree, you are on a worktree branch, not on the trunk, whatever a `gitStatus` snapshot claims.

* The session-start context block can report `Current branch: master` for a session whose worktree is really on its own branch (e.g. `worktree-<name>`) with no upstream configured. The snapshot is taken once and describes the main checkout, not the worktree, so never take branch identity from it.
* Execute `git rev-parse --abbrev-ref HEAD`, or `git worktree list`, before applying any rule that keys off which branch is checked out, including “don’t branch first; commit on the current branch”.
* That missing upstream is the whole reason for the push procedure below.

### Pushing from a worktree

The local trunk is unreachable from inside the worktree, so treat `origin/master` as the trunk and rebase from and push to that.

* Do not try to move the local `master`. Git refuses to update a branch that another worktree has checked out, and redirecting a command into the main checkout with `git -C` is refused too, because a worktree session’s Git operations must target its own worktree.
* Rebase onto `origin/master` rather than the local `master`, which is often behind. Execute `git fetch origin`, then `git rebase origin/master`. This is what makes the later push a fast-forward.
* Re-run the lint, build, and test chain after rebasing and before pushing. The rebased tree combines your commits with trunk commits that have never been tested alongside them.
* Push with an explicit refspec: `git push --no-verify origin HEAD:master`. The `--no-verify` is right here only because the chain has just been run on these exact commits; without that, let the hook run.
* Do not push with `diffdash`. A worktree branch has no upstream, so `--auto-push` pushes the branch itself to `origin` as a new remote branch, and still reports “Changes pushed successfully”. Commit with `diffdash --non-interactive --auto-commit --disable-push`, then push by hand with the refspec above.
* Confirm where a push landed by reading the refs rather than believing the success message, using `git for-each-ref refs/remotes/origin`. Check that `refs/remotes/origin/master` has actually moved to your commit.
* Say in your summary that the main checkout now needs `git pull --ff-only`, because pushing to `origin` leaves the user’s local `master` behind.

### Scripts on the PATH are not from this checkout

If you are in a worktree, you should not attempt to link the local binaries into the PATH or expect them to be on the PATH.  Any binary in package.json that you invoke without a path will run the main checkout’s compiled code, so it does not exercise your edits. Never run `jn_node_bin.js --do-link` or `--do-shim` from a worktree - that would repoint the shared shims at the worktree’s dist and break the main checkout and every other session.

### Syncing the subsets waits for the main checkout

If you are in a worktree, `jn_subsets_typescript.js` copies from the main checkout, not from the worktree, so a sync carries your work only after it is pushed and the user has pulled the main checkout. Git operations in the main checkout are refused from a worktree session, but each subset is a repository of its own and can be committed there.

### There is no need to rebuild memory

If you are in a worktree, there is no need to rebuild `source_files.md` and memory files (like project `CLAUDE.md` and `AGENTS.md`) using `jn_agent_repo.js --do-build-memory` as these files will not persist.

### Keep the user informed of the worktree status

If you are in a worktree, there is a danger that work will be lost if the worktree is removed (which also deletes the branch). At the end of every turn, at the end of your work summary, tell the user either that is safe to remove the worktree, or that the working directory is dirty, or that some commits have not yet been pushed to origin.

### Opting a repo into worktree bootstrapping (Claude Code only)

A repo opts in with two marker files.

* `.worktreeinclude` lists git pathspecs naming the git-ignored files Claude Code copies from the main checkout into each new worktree. This is for some files that are Git-ignored.
* `.hook-install-node-modules` opts the repo into the `SessionStart` hook in `~/.claude/settings.json` that runs `jn_node_install.js --do-clean` when `node_modules` is absent.

Three things to know about them:

* The copy skips symlinks. Never add pathspecs which are or contain symlinks.
* Never add `node_modules` to `.worktreeinclude` - it doesn’t work properly.
* The `worktree.symlinkDirectories` setting offers `node_modules` symlinking instead, but we have decided not to use it.

## Miscellaneous

* Scripts that are designed to be executable need a shebang and executable mode permissions (even in `src`).
* Lint diagnostics are there for a reason - don't mark errors as ignored unless you have found no way to fix them.

## Best Practices

* Keep It Simple Stupid: write code that is easy to understand and maintain.
* Don't Repeat Yourself: if sections of code are mostly the same then the code should be refactored.
* Principle of Least Astonishment: code should behave in a way that is expected by someone familiar with the language.
* Protect against simple mistakes: if function parameters are supplied in the wrong order the build should fail.
* Architect for testability: consider both unit tests and integration tests.

## Task Completion

Before considering any change as complete, you must:

* write unit tests
* run a lint, and fix any errors
* run a build, and fix any errors
* run any tests, if they exist
* update the Docbot documentation, if necessary
* update the planning documents, if necessary
* update the README and other documentation

## Available Linux Commands

All common Linux utilities are available including:

* `bun` - our test runner and package manager for Node.
* `chmod` - change file permissions.
* `comm` - compare two sorted files line by line.
* `diff` - find differences between files.
* `find` - find files which have matching characteristics.
* `git` - examine the commit history and status of changes.
* `grep` - find specific lines from files.
* `rg` - find specific lines from files (ripgrep)
* `sed` - stream editor.
* `sort` - sort a file or stream alphabetically.
* `xargs` - run a command for each line of the input
