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
* A program can not be imported by a test. `cli_make_parser` parses `process.argv` when the module loads, and `main()` runs at the top level, so an import stops at the argument error or runs the program. To test a program’s logic in process, move it into a library named after the program, such as `lib_jn_install_tool` for `jn_install_tool` or `lib_has_collect` for `jn_has_auto_save`, and leave the program with its parser, epilogue and `main()`. Otherwise, run the built program from `dist` with a scratch `HOME`, as most program tests do, but only for a program that is safe to run that way.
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
These paragraphs of documentation will be assembled into `planning/program_files.md` and `planning/library_files.md` by running `jn_agent_repo.js --do-build-memory`, which also writes the short `AGENTS.md` that points to them - do not update these files yourself.
If you alter any documentation, please mention this in your summary.

## Git Usage

* Commit to Git liberally. Always lint, build, and verify your changes first, if possible.
* Do not use the `git` binary to commit Git changes - use `diffdash` instead. Always load the /my-diffdash skill before doing this for further instructions.

## Worktrees

Make a Git worktree of the repository before the first edit, and do all the editing there rather than in the main checkout. Follow the agent’s skill on Git worktrees for where to put it and how to create, commit from, push from and remove it.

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
