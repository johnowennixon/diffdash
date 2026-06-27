# Developer Workflow Guide for TypeScript

## Best Practices

* Keep It Simple Stupid: write code that is easy to understand and maintain.
* Don't Repeat Yourself: if sections of code are mostly the same then the code should be refactored.
* Principle of Least Astonishment: code should behave in a way that is expected by someone familiar with the language.
* Protect against simple mistakes: if function parameters are supplied in the wrong order the build should fail.
* Architect for testability: consider both unit tests and integration tests.

## Docbot documentation

We automatically maintain a paragraph of Markdown documentation about each TypeScript source file under the `doc/src` directory.
These paragraphs of documentation can be assembled into planning/source_files.md and then on to AGENTS.md by running `jn_repo_agents.js`.
Do not edit files under `doc` yourself - always either delete them and/or change them using Docbot.
After adding/deleting any TypeScript program or library file, run `docbot` to see what needs changing.
You can then run `docbot` with other options to generate missing documentation or to prune unneeded documentation.
If you significantly alter a TypeScript program or library file, delete the markdown file and re-generate with Docbot.
Do not just delete and re-generate the markdown after every edit - only if you assess the current documentation as stale.
If you alter any documentation, please mention this in your summary.

## Task Completion

Before considering any change as complete, you must:

* run a lint, and fix any errors
* run a build, and fix any errors
* run any tests, if they exist
* update the Docbot documentation, if necessary
* update the planning documents, if necessary
* update the README and other documentation

## System Packages

* AI agents must never attempt to install system packages - if you want this done, ask for this to be done by a human.

## Git Usage

* AI agents should not use Git to commit or push software - let the humans do this.

## Useful Bash snippets

Try running these Bash commands:

* to lint the code, run `bun run lint`
* to build the code, run `bun run build`
* to run the unit tests, run `bun run test:bun` (Bun runs the specs under `test/`)
* to lint, build and unit test in one step, run `bun run test`
* if the Git repo is `jet`, occasionally run `bun run lint:eslint` as well, because `bun run lint` does not include ESLint there
* to fix formatting issues in source code, run `bun run fix:biome`
* to fix formatting issues in markdown documents, run `bun run fix:markdownlint`

## Library Usage

* Prefer to use available libraries rather than writing code.
* Prefer to use libraries that are locally available rather than importing external libraries.

## Fixing lint errors

* Many errors, especially formatting errors, can be auto-fixed with `bun run fix:biome`.
* The diagnostic is there for a reason - don't mark errors as ignored unless you have found no way to fix them.

## Miscellaneous

* Scripts that are designed to be executable need a shebang and executable mode permissions (even in `src`).

## Available Linux Commands

All common Linux utilities are available including:

* `bun` - our test runner and package manager for Node.
* `chmod` - change file permissions.
* `comm` - compare two sorted files line by line.
* `diff` - find differences between files.
* `find` - find files which have matching characteristics.
* `git` - examine the commit history and status of changes.
* `grep` - find specific lines from files.
* `sed` - stream editor.
* `sort` - sort a file or stream alphabetically.
* `xargs` - run a command for each line of the input
