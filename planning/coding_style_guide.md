# Coding Style Guide for TypeScript

This document outlines the coding style conventions for our TypeScript projects. Adhering to these guidelines will help ensure code readability, maintainability, and collaboration within the team.

Many of these coding style rules are enforced using linters and other tools.

## Formatting and Structure

### Indentation

* Use 2 spaces for indentation. Avoid tabs.
* Consistent indentation should be maintained throughout the codebase.

### Line Length

* Aim for a maximum line length of 120 characters.
* Break lines where it improves readability, such as after commas, operators, or before long function arguments.

### Whitespace

* Use a single space around operators (e.g., `=`, `+`, `-`, `*`, `/`, `==`, `!=`, `&&`, `||`, `<`, `>`).
* Use a single space after commas in lists and object literals.
* Use blank lines to separate logical blocks of code, function definitions, class members, and control flow structures.
* Do not use bracket spacing.
* Use blank lines liberally within functions.
* Avoid having two blank lines in a row.
* Avoid trailing whitespace at the end of lines.
* All text files must end with a final newline.

### Braces and Curly Brackets

* For blocks (e.g., `if`, `else`, `for`, `while`, function bodies, class definitions), place the opening brace on the same line as the statement, followed by a space.
* Place the closing brace on a new line at the same indentation level as the opening statement.

### Semicolons

* Do not terminate statements with semicolons unless absolutely necessary.

### String Literals

* Use double quotes for string literals
* Use single quotes for string literals that contain double quotes
* Use template literals (with backticks) for string interpolation
* Never put a non-printing character (a control character, zero-width character, or other invisible codepoint) directly in a string literal. Name it as a constant in `lib_char_control` using its `\u{…}` escape with a comment saying what it is. A raw invisible character can not be seen in a diff or an editor, and one was silently lost in a file rewrite, turning a record separator into the empty string. The `lib_source_scan` test fails the build if any source or test file contains one.

## Naming Conventions

### Variables

* Use snake_case for variable names.
* Names should be descriptive and indicate the purpose of the variable.
* Avoid single-letter variable names except for very short-lived loop counters (e.g., `i`, `j`).
* Use meaningful boolean variable names that clearly indicate a true/false state (e.g., `is_active`, `has_feature`).

### Constants

* Use UPPER_SNAKE_CASE for module-level constant names.
* A program’s own constants take plain names, with no prefix taken from the program’s name: `MAX_OUTPUT_TOKENS` in `jn_llm_ask.ts`, not `LLM_ASK_MAX_OUTPUT_TOKENS`. Such a prefix reads as if the constant came from a library of that name, here `lib_llm_ask`, and several program names do match a real library.
* Declare constants using `const`.
* Consider using `as const`.

### Functions and Methods

* Use snake_case for function and method names.
* In a library, names of functions should start with the words in the file name after `lib_`. The remainder should be verbs or verb phrases that clearly indicate the action (e.g., `debug_inspect_if`, `llm_chat_generate_text`, `pushover_send`).
* A program’s own functions take plain names, with no prefix taken from the program’s name, for the same reason as its constants.
* One exception to the module-prefix rule: a tiny unexported helper whose only job is to construct entries of a large static data table in the same file takes a short bare name, so the call sites read as data rows rather than code (e.g. `config_user` and `config_sudo` in `lib_has_configs.ts`). Ordinary local helpers still carry the prefix. Do not "fix" these two names.
* Where a helper comes in variants, give every variant an explicit discriminating suffix rather than leaving one as the unmarked default: `config_user` and `config_sudo`, not `config` and `config_sudo`.
* Do not give a function a boolean mode flag, and do not default an argument that carries intent. Split it into separate functions, or require the argument explicitly at every call site so the intent is visible where the call is written. `file_sync_make_symlink` requires its `kind` for exactly this reason.

### Classes, Interfaces and other Types

* Use PascalCase for names of types and classes.
* In a library, names of types should start with the words in the file name after `lib_`. The remainder should be nouns or noun phrases representing the object or concept the class models (e.g., `DebugChannel`, `EnvRecord`, `MessageResult`).
* A program’s own types take plain names, with no prefix taken from the program’s name, for the same reason as its constants.

### Enums

* Do not add any new enums.

### Namespaces

* Do not add any new namespaces.

### Files

* Use snake_case for file names.
* Many program filenames start with a two-character code indicating the user base.

## Comments

* Do not add comments to code that you haven't written.
* Do not write JSDoc comments.
* Do not write comments that can be easily intuited from the code.
* Absolutely write comments if the code is non-obvious or there is trickiness involved.
* Block comments may be used to temporarily remove code that might be added back later.
* Comments may be used as hints to linters.
* Prefer to name functions to make comments elsewhere unnecessary.
* If you think a comment is outdated, edit it or delete it.

## TypeScript Specific

### Formatting

* Always include a trailing comma in multi-line function parameter lists.

### Types

* We use TypeScript in strict mode.
* The `any` type is banned - both explicit and implicit.
* Prefer type aliases to interfaces.
* If you use a type exported by another module, import the type itself instead of using a property of a namespace import.
* Types must be imported with a `type` keyword.

### Functions

* Functions should have their return types explicitly defined.
* Prefer named functions, but you can use arrow function for short inline functions.
* Prefer parameters using destructured objects for functions with many parameters.

### Arrays

* Prefer generic `Array<T>` syntax instead of `T[]`.

### Imports

* Use import/export syntax and avoid using `require`.
* All imports should be at the top of the module (after any module-level documentation comments).
* Group imports in the following order, separated by a blank line:
  1. Standard library imports
  2. Third-party imports
  3. Local module imports
* Groups of imports should be separated by blank line.
* Imports should be sorted alphabetically (on the imported filename) within each group.
* Prefer named imports. As much as possible, avoid default imports and wildcard imports.

## Programming Paradigm

### Style

* Most code should be written in a simple Imperative Programming style.
* Keep data structures simple and elegant - only use a class if necessary.
* Rather than singleton classes, just use a module.
* You may use `map`, `filter`, `reduce` and similar. But avoid more complex Functional Programming.
* Avoid Object-Oriented Programming unless there is a clear use-case.
* Consider using declarative structures if it simplifies the code and maintenance.
* Keep a static data table uniform, with every row the same shape and naming its values through the same kind of reference. A case that does not fit the pattern goes in code after the table, not in a differently shaped row.

### Error Handling

* If an error is unrecoverable, prefer to immediately abort rather than throwing exceptions.
* If a function call can be reasonably expected to throw an exception, the exception should be caught and converted to a boolean result.
* Conversely, if a function call might throw an exception but this is not expected, prefer to let the exception pass up the call chain and be printed out by the top-level program.
* When a function runs a child process or another step that can fail, return whether it succeeded, and have each caller pass that result on rather than discard it. The program records each failure with `okay_failed` and ends through `okay_show_exit`, so a failure always ends in a non-zero exit. Where a program works through several items, such as sites or repositories, it carries on after a failure and still exits non-zero.
* Do not swallow a child’s stderr to hide routine noise, because that hides its errors too. Remove the noise at its source instead, for example with an option that silences the tool’s status output.
* Check for a required executable inside the function that runs it, never at module level. A check made when the module is imported stops every program and test that imports it, even one that never uses the tool, and it stops a program’s `--help` too.
* A shell command built as a pipeline starts with `set -o pipefail &&`, because otherwise a failed first stage, such as a download piped into `sh`, is hidden by the last stage’s success.

## Other

### File Layout

* Source files should not be placed in a hierarchy.

### Characters

* Character literals (e.g. `"$"`) should be retrieved from a library instead of hardcoding. This includes the empty string.

### User Messages

* For messages displayed to the user, prefer curly quote marks to straight quote marks.
