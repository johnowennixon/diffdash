# Local Library Guide for TypeScript

## General

* Local libraries should be placed in the root of the `src` directory.
* Local libraries should use the `lib_` prefix (e.g., `lib_tell.ts`).
* If you want a hierarchical structure of libraries, use multiple segments in the library filename e.g `lib_char_digit.ts`.
* Local libraries are likely to be synced between projects that you can not see - so don't make breaking changes.
* Some of those projects are published as open source. A library, its tests, its Docbot paragraph and its messages must therefore not name private programs, agent skills, private databases or an employer. Describe the behaviour in general terms instead.
* If you want to write a new local library, make it as general purpose as possible.
* If you need to write a local library that is only useful for this project, include this project's name in the filename.

## Available local libraries

* Use local library `lib_abort` to handle unrecoverable errors.
* Use local library `lib_ansi` to format text with ANSI codes like bold and italic.
* Use local library `lib_arg_push` for construct command-line arguments for subprocesses.
* Use local libraries `lib_assert_*` to enforce types and invariants.
* Use local libraries `lib_char_*` instead of hard-coding character strings.
* Use local library `lib_child` to spawn subprocess commands.
* Use local library `lib_cli` for parsing the supplied command-line arguments.
* Use local library `lib_datetime` when processing timestamps.
* Use local library `lib_debug` if you want to output a debug message.
* Use local library `lib_env` to read environment variables.
* Use local library `lib_file_glob` to build lists of files that match patterns.
* Use local library `lib_file_io` if you need to read or write files.
* Use local library `lib_file_path` as an alternative to Node's path library.
* Use local library `lib_stdio_write` to output raw text to console.
* Use local library `lib_tell` to output message lines to console in standard colour styles.
* Use local library `lib_text` to manipulate strings contains many lines of text.
* Use local libraries `lib_tui_*` to format output for text user interfaces.
* Use local library `lib_tui_columns` rather than typing runs of spaces: `SPACES_2` for the gap between columns or the indent of a nested line, and `tui_columns_align_labels` to line up values beside a block of labels. Use `tui_repeat_spaces` from `lib_tui_repeat` for any other width.
* Use local library `lib_tui_table` to lay out aligned columns, with or without a heading row, rather than padding fields by hand. Its `to_lines_fitted` cuts a plain table’s last column with an ellipsis so that every line fits the terminal, rather than summing column widths by hand. A table prints only once every row is in, so a listing that waits on a network fetch for each row shows `lib_tui_progress` while it fetches.
* There are many more local libraries - too numerous to list here.
* If you can see the `jet` folder, you can copy libraries from there to this project.
* If you do copy a library from `jet`, please also copy the associated markdown file within the `docbot` directory.

## Command-line conventions

* When building a parser with `lib_cli`, the mutually exclusive group that selects what a program does is named `commands`, and every member of it starts with `do_`, giving flags such as `--do-link`, `--do-backup` and `--do-build-memory`.
* This applies only to a group whose members are different behaviours. A group whose members are different objects to act on is named for the object, and its members keep plain names. For example, `jn_process_kill` names its group `targets` and gives that group the flag `--google-chrome`.
* The test is what varies between the members: a different verb makes it a command, a different noun makes it an object.
* Options that adjust how a command runs, rather than choosing which command runs, keep plain names (e.g. `--yes`, `--debug-data`).
* An option that answers a confirmation prompt in advance is named for the action it lets go ahead, as revisionist’s `--update-references` is, rather than `--yes`. In jet, `--yes` means “make the changes, otherwise dry-run”, which is a different job.
* This lets a reader tell at a glance which flags select an action and which merely modify one.
* An option or positional that only some commands use is refused by the others with an error naming it, never silently ignored. A value given to a command that ignores it reads as though it took effect.
* Such an option can not take its default from the parser, because a parsed default can not be told apart from a value the user gave. Make it optional, apply the default in code, and state the default in its help text.
* Each mutually exclusive group gets a help section of its own, headed by its schema key with underscores turned into spaces. Because the key is the heading, name the group with a noun that reads well above its members, such as `commands`, `targets` or `harness`.
* Give every group a description as the second argument of `cli_meg_required` or `cli_meg_optional`. A required group’s description starts “Exactly one of these must be given, to choose …”, and an optional group’s starts “At most one of these may be given, to …”. For an optional group, add a second sentence saying what happens when none is given, but only once the code has confirmed it. A required group with a single member says “This must be given, as it is the only command so far.”, naming its own kind of member in place of “command”.
* Pass a `title` only where the key can not be renamed, for example because other shared libraries read it, and add a comment saying why. The heading should otherwise match the key.
* A metavar names one value, so a list option takes a singular one: argparse prints `--jira-issue ISSUE [ISSUE ...]`. A plural is right only when each value itself holds several items, as with `jn_google_mail`’s comma-separated ADDRESSES.
* Help text refers to an option’s value in lowercase. Capitals in help text are kept for acronyms and for naming another option’s metavar.
* A value option whose key has more than one word gets an explicit metavar, because the fallback prints the whole key, as in `--do-exec-bash DO_EXEC_BASH`. A single-word key may rely on the fallback, which already gives `--days DAYS`.
* `cli_make_parser` also takes an optional `epilogue`, which is printed after every option and group, for the longer explanation that the one-line `description` has no room for. Separate its paragraphs with blank lines, and each is wrapped to the terminal width. A line that starts with whitespace, such as an example command, is kept as written unless it is wider than the terminal, when it is broken at spaces outside quotes into shell continuations, each ending in a backslash. Write each example command on one line, and do not split it by hand. When help is not going to a terminal, it is wrapped to 160 columns.
