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
* A check on the whole repository rather than on one module, such as `repo_source_scan.test.ts`, goes in a file named after no module. `jn_imports.js` treats a test named after a module as part of that module, so pruning an unused library also prunes its test, while a test named after no module is kept and keeps every library it imports. Any other `.ts` file in `test/`, such as a `fixture_*` helper or a Vitest setup file, is treated the same way.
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

A session started in the main checkout can make a worktree of its own under `.worktrees/<name>`, on a branch of the same name, and do its editing there while `master` stays checked out in the main checkout. Most of this section is about that kind. Claude Code can instead start a session inside a worktree it made for it under `.claude/worktrees/<name>`, and what differs for that kind is in “Worktrees made by Claude Code” at the end.

### When to make a worktree

Whenever you are about to edit files in a repository that has a `.worktrees` directory, make a worktree before the first edit and do all your editing there rather than in the main checkout. The directory is the repository’s sign that it ignores `.worktrees/*` in its `.gitignore` and in its linters’ own ignore lists, so tools run in the main checkout do not process a worktree’s files a second time. In a repository without one, edit in the main checkout.

The work must have a ticket in the issue tracker before a worktree is made for it, and that ticket must be In Progress. Move it to In Progress if it is not there already, and if there is no ticket, ask the user rather than making a worktree. The ticket must not move out of In Progress until the worktree and its branch have both been removed.

A session has at most one worktree at a time. Never take over a worktree that already exists: any worktree other than the one you made belongs to another session.

Making the worktree’s branch is a deliberate exception to the global rule “don’t branch first; commit on the current branch”. Once the branch exists, the rest of that rule applies to it.

### Naming the worktree

The worktree’s directory and its branch share one name.

* If the session has been renamed, and the name passes `git check-ref-format --branch <name>`, use that name, such as `JN-283`. An automatic title given by the harness is not a name.
* Otherwise, or if a branch or directory of that name already exists, make one up from the session id with `printf '%s' "<session id>" | jn_aerobic_zebra.js --stdin --identifier`. The session id is in `$CLAUDE_CODE_SESSION_ID` in Claude Code and in `$CODEX_THREAD_ID` in Codex.

### Creating the worktree

From the main checkout, execute `git fetch origin`, then `git worktree add -b <name> .worktrees/<name> origin/master`. The branch then starts from what is on the remote, which is what the push procedure below rebases onto, and leaves out any commits in the main checkout that have not been pushed.

A new worktree has no `node_modules`, so it can not be linted, built or tested until they are installed. Change into the worktree and execute `jn_node_install.js --do-clean` there before making any edits.

### Working in the worktree

* Change into the worktree once, and stay there. In Claude Code the change carries over to later commands only when the worktree lies inside the directory the session started in. A session started elsewhere, such as `~/xyz`, is put back after every command and reports only “Shell cwd was reset”, so start each command with `cd <worktree> &&`. In another harness, check with `pwd`.
* A command that changes directory outside the repository, such as into the session scratchpad, does not leave the shell there. Claude Code puts it back in the folder the session started in, which is the main checkout and not the worktree, and it reports this only as “Shell cwd was reset”. Run such a step in a subshell, `( cd <dir> && … )`, or change back into the worktree straight afterwards and confirm with `pwd`. Otherwise the next edit or commit lands in the main checkout.
* Give every file path from the worktree’s root, `<repo>/.worktrees/<name>/…`, including for files you read before the worktree existed. A path into the main checkout edits the main checkout.
* Before each commit, execute `git -C <main checkout> status --short`. Any change of yours that shows there was made in the wrong place, and belongs in the worktree before you commit.
* Before applying any rule that keys off which branch is checked out, execute `git rev-parse --abbrev-ref HEAD` in the directory you are working in. You are on the worktree’s branch, not on the trunk.
* After a compaction you may not remember making the worktree. A current directory under `.worktrees/`, on a branch of the same name, shows that it is yours, so carry on there.

### Running edited programs

A program run by its bare name goes through its shim in `~/.local/bin` and runs another checkout’s compiled code, so it does not exercise your edits. Run the program from its source instead, with `bun src/<program>.ts` from the worktree’s root. A program it starts by bare name still runs the other checkout’s copy, so a test of a program that calls its siblings exercises only the one you ran.

Until the main checkout pulls, its `dist` still runs the code from before the change. A refactor meant to leave output unchanged can therefore be checked by running the same read-only command through both builds, `node <main checkout>/dist/src/<program>.js` and `node dist/src/<program>.js`, and comparing the bytes. Where the output depends on the terminal width, run each under `script -qec "stty cols 120 rows 50; …" /dev/null`.

Never run `jn_node_bin.js --do-link` or `--do-shim` from a worktree - that would repoint the shared shims at the worktree’s dist and break the main checkout and every other session.

### Pushing from a worktree

With `push.default` set to `simple`, a plain `git push` from the worktree refuses, because the branch tracks `origin/master` under another name. So treat `origin/master` as the trunk, rebase from it, and push to it with an explicit refspec.

* Do not try to move the local `master` from inside the worktree. `checkout`, `branch -f`, and a fetch or push into the repository itself all refuse, because the main checkout has `master` checked out. `git update-ref` does move it, but leaves the main checkout’s index and working tree on the old commit, so it shows your changes reversed as staged edits.
* Rebase onto `origin/master` rather than the local `master`, which is often behind. Execute `git fetch origin`, then `git rebase origin/master`. This is what makes the later push a fast-forward.
* Re-run the lint, build, and test chain after rebasing and before pushing. The rebased tree combines your commits with trunk commits that have never been tested alongside them.
* Push with an explicit refspec: `git push --no-verify origin HEAD:master`. The `--no-verify` is right here only because the chain has just been run on these exact commits; without that, let the hook run.
* Do not push with `diffdash`. Its `--auto-push` makes a plain push, which refuses here for the reason above. Commit with `diffdash --non-interactive --auto-commit --disable-push`, then push by hand with the refspec above.
* Confirm where a push landed by reading the refs rather than believing the success message, using `git for-each-ref refs/remotes/origin`. Check that `refs/remotes/origin/master` has actually moved to your commit.
* Pushing to `origin` leaves the main checkout’s `master` behind, so bring it up to date with `git -C <main checkout> pull --ff-only`. Git refuses when the main checkout holds an uncommitted edit to a file the pull would change, or commits of its own that are not on `origin`. If it refuses, leave the main checkout alone: report the blocking files or commits, and put off the subset sync and the memory rebuild below until the user says the main checkout is clear.
* Pulling rebuilds nothing, and the shims in `~/.local/bin` run the main checkout’s `dist`, so the installed command keeps running the old code until `bun run build` has run in the main checkout. After a pull that brings in source changes, build the main checkout, then run the changed program by its bare name to confirm the installed command behaves as it did in the worktree.

### Syncing the subsets and rebuilding memory wait for the main checkout

`jn_subsets_typescript.js` copies from the main checkout, not from a worktree, so a sync carries your work only once it is pushed and the main checkout has pulled it. Likewise, do not rebuild `source_files.md` and the memory files (like project `CLAUDE.md` and `AGENTS.md`) with `jn_agent_repo.js --do-build-memory` in a worktree, as they will not persist there. Do both in the main checkout after pulling it.

### Removing the worktree

At the end of any turn in which everything on the branch has been pushed to `origin/master` and the worktree is clean, remove it.

1. Change out of the worktree, back to the main checkout.
2. Execute `git worktree remove .worktrees/<name>`. Git refuses if the worktree has uncommitted changes.
3. Execute `git branch -d <name>`. The branch tracks `origin/master`, so Git refuses unless everything on it is there.

If Git refuses either, stop and report rather than forcing it, and leave the ticket In Progress. Only once both are gone may the ticket move on. A later request for more edits gets a fresh worktree, which can reuse the same name and branch.

### Keep the user informed of the worktree status

At the end of every turn, end your work summary with the worktree’s path, and say either that it has been removed or why it was kept: its working directory is dirty, or some commits have not yet been pushed to origin.

### Worktrees made by Claude Code

A session that Claude Code started inside a worktree under `.claude/worktrees/<name>` is on a branch named `worktree-<name>` and is confined to that worktree, which changes five things.

* The session-start `gitStatus` snapshot can report `Current branch: master`, because it is taken once and describes the main checkout, not the worktree. Never take branch identity from it.
* Git operations in the main checkout are refused, including a command redirected there with `git -C`. So the session can not pull the main checkout, sync the subsets or rebuild memory: say in your summary that the main checkout now needs `git pull --ff-only`, and leave the rest to the user. Each subset is a repository of its own and can still be committed there.
* Removing the worktree also deletes its branch, so commits not yet pushed are lost with it.
* Claude Code copies the gitignored files that `.worktreeinclude` lists from the main checkout into the worktree, skipping symlinks. The list holds only `AGENTS.md`, which Claude Code loads as project memory, so the session starts with this guidance.
* The worktree also starts without `node_modules`, so install them there as described under “Creating the worktree”.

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
