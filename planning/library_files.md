# Library Files

## src/lib_abort.ts

Provides ways to stop a program with warnings or errors. Formats messages with colors for clarity. Always exits the process after displaying the message.

## src/lib_ansi.ts

Provides tools to add colors and styles to text in the terminal. Offers functions to make text bold, dim, italic, or colored in various shades. Also includes a way to remove ANSI color codes from text.

## src/lib_arg_convert.ts

Converts between string and array representations of arguments. Handles splitting strings into arrays and joining arrays into strings. Uses a space character as the default separator.

## src/lib_arg_type.ts

Defines types for command-line arguments, supporting single strings or arrays of strings. Allows combining both types into a union for flexible usage. Simplifies handling different argument formats in a consistent way.

## src/lib_assert_type.ts

Checks if a value matches a specific type and stops execution if it does not. Handles booleans, numbers, strings, and objects with clear error messages. Relies on helper functions to verify types and manage failures.

## src/lib_calendar.ts

Provides constants for time conversions like seconds in a minute or days in a year. Defines relationships between units such as hours to seconds or months to days. Uses floating-point math for accuracy in calculations involving leap years.

## src/lib_callback.ts

Defines types for callback functions used in the code. Supports simple void callbacks, promise-based ones, and callbacks with parameters like ports or results. No implementation logic is included, only type definitions.

## src/lib_char_box.ts

Provides a constant for the Unicode heavy horizontal box drawing character. The character can be used to create visual dividers or borders in text-based interfaces. This single constant is part of what appears to be a collection of box-drawing characters for text formatting.

## src/lib_char_control.ts

Defines common control-character constants and a function to clean hidden formatting from text. Removes a set of invisible or bidirectional Unicode characters from a string so they do not remain in stored data. Uses a single empty-string value to replace matches and returns the cleaned text.

## src/lib_char_digit.ts

Provides string representations of the digits from 0 to 9 as named constants. Makes code more readable by allowing developers to reference digit characters by name instead of using string literals. Helps maintain consistency when working with digit characters throughout an application.

## src/lib_char_empty.ts

Provides a constant for an empty string. Helps avoid magic strings in code. Can be imported wherever an empty string literal is needed.

## src/lib_char_punctuation.ts

Provides named constants for common punctuation and special characters. Makes code more readable by replacing literal character use with descriptive variable names. Helps prevent typos and improves maintainability when working with special characters in string operations.

## src/lib_char_smart.ts

Provides functions to normalize smart quotation marks and dashes by converting them to their simpler equivalents. Exports constants for left and right double and single quotation marks along with em and en dashes. Offers two main operations: one to replace smart dashes with standard hyphens, and another to convert all smart quotation marks back to plain straight quotes.

## src/lib_child.ts

Handles running other programs and collecting their text results. Provides synchronous and promise-based ways to run a command, control input/output behavior, and report whether the child process failed or timed out. Returns simple result objects with captured stdout, stderr, exit and error details so callers can decide what to do next.

## src/lib_cleanup.ts

Registers and runs cleanup tasks when the program exits, on signals, or on uncaught exceptions. It lets code add or remove named cleanup tasks that run in reverse order and distinguishes quick vs slow tasks, prints debug and status messages as it runs them. It also handles process signals and exit behavior, prints stack traces for uncaught exceptions, and can mark normal exit as okay to show an okay message.

## src/lib_cli.ts

Builds a system for declaring and parsing command-line arguments with type safety and support for different argument kinds like strings, integers, booleans, choices, and lists. The module provides builder functions to define argument schemas and wraps the argparse library to register those schemas as arguments, including support for mutually exclusive groups of options. It converts parsed command-line output into typed objects that match the structure of the original schema.

## src/lib_credentials.ts

Handles reading, writing, encrypting and decrypting credential values stored under a user directory. Validates names, chooses between encrypted and plaintext forms, and returns values from either the environment or the store. Exposes helpers for comments, listing names, and producing a shell-safe profile array of all credentials.

## src/lib_datetime.ts

Utility routines for creating and formatting date and time values in UTC and local time. It parses ISO date strings and compact numeric timestamps, produces ISO-style strings and filename-safe timestamps, and provides helpers for getting the current time plus or minus days or hours. It validates full-date inputs and will abort with an error message when a supplied date is not a real calendar date.

## src/lib_debug.ts

Provides a way to manage and control debugging channels for different parts of an application. Allows enabling or disabling specific debug channels based on environment variables. Offers functions to inspect and log objects with optional names and conditional checks.

## src/lib_diffdash_add.ts

Adds a prefix, a suffix, an issue key, or a footer to a commit message. A prefix and suffix go on the first line, and if neither is given the message is returned unchanged. An issue key is bracketed at the very start, and the footer names the tool, version, time, and model.

## src/lib_diffdash_cli.ts

Provides options for controlling how Git commit messages are generated and handled. Supports adding prefixes or suffixes to messages and automating Git actions like staging, committing, and pushing. Includes debugging features for inspecting inputs and outputs when working with large language models.

## src/lib_diffdash_config.ts

Reads and merges optional user and project configuration values for DiffDash into a single runtime configuration object. It loads a JSON5 config file from the home directory and the current project, applies any environment entries, resolves language and LLM settings from CLI inputs and available model details, and prepares flags and options used by the program. It also handles version and model-list CLI commands, enables debug channels, and returns the assembled configuration.

## src/lib_diffdash_llm.ts

Provides a list of supported LLM models and their default or fallback options. Exposes details and choices for these models to be used elsewhere. Relies on environment variables to set the default model if specified.

## src/lib_diffdash_sequence.ts

Handles the sequence of steps for managing Git commits and changes. Provides options to add, preview, commit, and push changes with various configurations. Supports comparing different commit message generation models before finalizing.

## src/lib_dir_sub.ts

Lists names and paths of immediate items inside a directory. It returns all entry names or filters those entries to return only file names, file paths, directory names, or directory paths using the filesystem listing. Some entries that are symlinks may be included in the raw name list but are excluded from the typed file-or-directory lists.

## src/lib_dir_user.ts

Provides a way to work with user directories by joining paths relative to the home directory. Uses environment variables to determine the home directory location. Simplifies creating paths for user-specific files or folders.

## src/lib_dir_work.ts

Provides the current working directory and allows changing it. Returns the directory path when queried. Updates the working directory when a new path is given.

## src/lib_duration.ts

Measures time intervals with high precision using system timers. Provides methods to start, stop, and calculate durations in nanoseconds, seconds, or milliseconds. Supports both exact and rounded values for convenience.

## src/lib_enabled.ts

Converts string values like \"0\", \"1\", \"true\", or \"false\" into a boolean, with a fallback option. Handles environment variables by checking their string values against common boolean representations. Ignores case and supports custom defaults for missing or invalid inputs.

## src/lib_english.ts

Provides rules for forming English plural nouns from singular forms. Handles common cases like adding \"s\" or \"es\" and exceptions like words ending in \"y\" or \"us\". Includes tests to verify the correctness of the pluralization rules.

## src/lib_env.ts

Provides utilities for working with environment variables. Handles fetching values with fallbacks or errors if missing. Allows setting new values in the environment.

## src/lib_error.ts

Provides ways to handle errors in a simple and flexible manner. Logs errors to the console or ignores them silently. Converts errors to readable text and can abort execution with a custom message.

## src/lib_file_io.ts

Reads and writes files in both binary and text formats. Handles file operations synchronously for simplicity. Uses Node.js file system methods under the hood.

## src/lib_file_is.ts

Checks on a file system path in a Node.js environment. Each check reports whether a path points to a directory, a regular file, a socket, or a symbolic link. Further checks report whether a path is executable or readable, and every check returns false when the path cannot be inspected.

## src/lib_file_path.ts

Simple helpers for working with file paths and the home directory. They return common path pieces like the system delimiter, joined paths, the last path segment, the parent directory, the file extension, whether a path is absolute, an absolute version of a given path, the current user home directory, and a path relative to a base directory. The functions directly wrap Node's path and os behavior and do not add extra logic.

## src/lib_file_sync.ts

Synchronous file-system support for creating and removing paths, managing links, changing permissions, renaming paths, and copying files or directories. It reads link targets and resolved paths, and reports a path’s permission bits without its file-type bits. Copying uses false for all optional settings unless specified, and relative links are rewritten to absolute paths into the source unless verbatim links are enabled.

## src/lib_git_message_display.ts

Displays Git commit messages in a formatted block with optional titles and separators. Uses a helper to center titles and pad lines for visual clarity. Relies on an external function to output the formatted content.

## src/lib_git_message_footer.ts

The footer a tool leaves at the end of a git message, naming the tool, its version, time, and model. A message can be checked for such a footer, and a found footer removed or split into its parts. A new footer is built from a tool name, version, and model with the current local time.

## src/lib_git_message_generate.ts

Building prompts that keep a commit message request within the model's allowed input, sending them to a language model, and tidying the reply. When the message fails a format check, generation repeats up to two more times, returning each rejected attempt. The result reports the message, any repairs, the time taken, and an error text on failure.

## src/lib_git_message_issue.ts

Recognition and formatting of issue keys in git messages. Text counts as a key only when it is two to four capital letters, a hyphen or a hash, and a number, with nothing else around it. An issue key can also be wrapped in square brackets.

## src/lib_git_message_prompt.ts

Provides prompts for generating Git commit messages in a conversational style. Formats the output as either structured JSON or unstructured text based on user preference. Includes reminders about Git diff syntax and guidelines for writing clear, concise messages.

## src/lib_git_message_repair.ts

Formatting repairs to a generated commit message that lose none of its text. After the summary, blank lines and empty bullets are dropped, asterisk bullets become dashes, and bullets holding several sentences are split. Trailing whitespace is trimmed, a missing full stop is added to the summary, and every bullet gains one only when all are unfinished whole sentences.

## src/lib_git_message_schema.ts

Provides a way to structure and validate Git commit messages. Defines a schema for a summary line and additional details. Formats the message with proper spacing and bullet points for extra lines.

## src/lib_git_message_sentence.ts

Plain text handling for a git message that splits it into sentences and checks whether text ends one. Closing quotation or bracket marks are ignored when looking for a full stop, exclamation mark or question mark. Splitting happens only at such a mark followed by a space and a capital letter, never inside backtick spans, open quotations, or after abbreviations.

## src/lib_git_message_validate.ts

Checks if a Git commit message meets specific formatting rules. Ensures the message is not too short or too long and follows a structured format with bullet points. Reports validation failures with clear reasons for rejection.

## src/lib_git_simple_open.ts

Provides helpers to open and check a git repository using a lightweight git library. Ensures the given path is resolved to an absolute path, opens the repository, and reports if the path is not inside a non-bare git tree. Also offers checks that refuse to operate when the repository is bare or when there are merge conflicts.

## src/lib_git_simple_staging.ts

Checks for staged and unstaged changes in a Git repository. Stages all changes and retrieves details about staged differences. Creates commits and pushes changes to a remote repository with optional verification.

## src/lib_inspect.ts

Provides a way to convert objects into formatted strings for inspection. Uses Node.js's built-in inspection tool with customizable depth and colors. Helps debug complex objects by showing their structure clearly.

## src/lib_json5.ts

Parses JSON5-formatted text into a JavaScript object. Uses the JSON5 library to handle relaxed syntax rules. Does not include any additional features beyond basic parsing.

## src/lib_language.ts

A list of language codes with their names, plus helpers for using them. A code from the config file is used when known, otherwise English, while an unknown code stops the program. It also gives the name for a known code and stops with an error for an unknown code.

## src/lib_llm_access.ts

Selection of the provider route for a named model, taking the first route whose key is present. Availability checks compare the chosen provider, and the model name, against the include and exclude filters. Requesting access stops with a message naming the environment variables to set when no route has a key.

## src/lib_llm_api.ts

Access to five language model providers: Anthropic, DeepSeek, Google, OpenAI and OpenRouter. It names each provider's key variable, gives a suggested number of requests to run at once, and builds a model from a provider, model name and key. Keys come from the environment first and then from a credential store, and an empty key counts as missing.

## src/lib_llm_chat.ts

Handles text and object generation using large language models with configurable parameters. Supports prompts, optional tools, and timeout controls while providing debugging information. Throws errors if the model's step count is outside expected bounds.

## src/lib_llm_config.ts

Handles configuration related to language models by gathering and organizing details like model name, API code, and access keys. Supports retrieving configurations for a specific model or all available models, considering exclusions and routing preferences. Provides a way to display information about the chosen model and its API source.

## src/lib_llm_list.ts

LLM model pricing and display helpers, including loaded-token and coding-session cost estimates, context labels, and dollar formatting. Renders model details in a compact table with pricing, context, capability, and reasoning columns, then reports model totals and pricing notes. Uses cache-read pricing directly and falls back to input pricing for missing cache-write rates.

## src/lib_llm_model.ts

Details about many language models are listed with their names, API codes, context sizes, and costs. Functions are provided to get details for given model names, list model name choices, and find a detail entry by model name. Errors are raised if an unknown model name is requested.

## src/lib_llm_results.ts

Provides a way to show a summary of results from multiple language model responses. It sorts the results by time taken and displays warnings for any errors found. It then shows details like model name, time, token usage, and provider information for successful responses.

## src/lib_llm_tokens.ts

Estimating and pricing language model tokens. It turns text length into a token count and back, using each model's own characters-per-token value when set, otherwise a shared measured default. It figures the cost in cents for a request, charging a higher price for the whole request when input passes a breakpoint, and reports usage when token debugging is on.

## src/lib_package.ts

Provides the name and version of the program from the package.json file. Handles scoped package names by removing the scope prefix. Returns default values if the name or version are missing.

## src/lib_parse_number.ts

Converts strings to numbers or undefined if the input is empty or undefined. Handles both integers and floating-point values. Provides simple parsing with no additional formatting or validation.

## src/lib_secret_check.ts

Finding secrets in text. Splits text into lines and spots known token shapes, lines marked secret, and long runs that may hold coded data, while safe lines and web addresses skip that guesswork. It warns of each find, stops for a real secret or when the user says the odd pieces are secrets, and can swap secrets for a marker.

## src/lib_source_scan.ts

Finds invisible or control characters in text files and reports their locations. Scans files under given directories for the requested extension, checks each line for the first non-printing or space-like character that is not an ordinary space, tab, LF or CR, and returns a list of compiler-style locators with file, line, column and codepoint. Helps detect stray zero-width, no-break, control and Hangul-filler characters so they can be removed or replaced.

## src/lib_stdio_tty.ts

Checks if the standard output or error streams are interactive terminals. Provides the number of columns available for the output streams if they are terminals. Does nothing else beyond these simple checks.

## src/lib_stdio_write.ts

Writes text to the program’s standard output or standard error reliably, handling short or partial writes and retrying if the pipe is temporarily full. Exits the process with a specific status if the write fails because the reader closed the pipe, and otherwise bubbles up unexpected errors. Pauses briefly between retries to avoid busy-waiting and provides convenience helpers to append a linefeed before writing.

## src/lib_string_array.ts

Provides tools for working with arrays of strings, including filtering, sorting, and transforming them. Handles common tasks like removing duplicates, excluding specific patterns, and comparing arrays. Focuses on simple operations without dependencies on other modules.

## src/lib_string_function.ts

Provides small utilities for working with plain text. Converts non-printable characters and out-of-range code points to safer forms, matches simple wildcard patterns against text, and offers helpers to remove or replace parts of a string in several common ways. Also includes simple sorting helpers and a converter from a list of pairs into an object.

## src/lib_string_types.ts

Defines types for working with strings in various ways. Includes types for maps, predicates, replacers, and objects that use strings. Focuses on string manipulation and storage without implementing specific logic.

## src/lib_tell.ts

Provides colored output for messages with optional timestamps. Supports different message types like errors, warnings, and success notifications. Silently ignores messages if configured or outputs them to standard error.

## src/lib_text.ts

Provides tools for splitting and joining text into lines, handling empty lines gracefully. Filters lines based on patterns, either keeping or removing matches. Uses simple operations to process text without modifying the original content.

## src/lib_tool_config.ts

Reading and combining tool configuration from a user file and a project file. Each file is parsed as JSON5 and checked against a defined shape, with a missing file counted as empty. Single values favour the project file, records merge key by key, and defaults fall back from an environment variable to a file to a built-in value.

## src/lib_tui_block.ts

Creates a bordered block of text with optional title and padding. Centers the title if provided and surrounds the content with separator lines. Uses a simple layout to make the content stand out visually.

## src/lib_tui_columns.ts

Alignment of value pairs beside labels in terminal text, so every value starts in the same column. The widest label sets the width, measured without colour codes, and each label is padded out to it before the separator and value are added. Also supplies a two-space gap used between columns and for the indent of a nested line.

## src/lib_tui_confirm.ts

Provides a way to ask for a yes or no confirmation from the user in a terminal interface. Accepts a message and a default boolean value to guide the user input. Returns a boolean based on whether the user confirms with yes or no.

## src/lib_tui_justify.ts

A set of small text layout tools for terminal display. The file aligns, pads, truncates, and centers text to fit a given column width while taking ANSI colour codes into account so visible columns line up correctly. It offers left, right, centre, and zero-padding behaviors and can optionally truncate with or without an ellipsis.

## src/lib_tui_list.ts

Provides a way to format an array of strings into a comma-separated list. Returns a dash if the array is empty. Uses predefined characters for commas and spaces.

## src/lib_tui_none.ts

Provides a way to handle undefined or null values by replacing them with a dash. Works with strings, numbers, or empty values. Simple and focused on clean output formatting.

## src/lib_tui_number.ts

Formats numbers for display with commas and money values. Handles rounding and splits money into units and cents. Uses helper functions for formatting but does not define them itself.

## src/lib_tui_quote.ts

Provides ways to wrap text in different types of quotes or brackets. Supports plain and smart quotes, round and square brackets, angle brackets, and backticks. Each function takes a string and returns it wrapped in the chosen symbol.

## src/lib_tui_repeat.ts

Provides a way to create strings filled with spaces. Uses a helper to pad an empty string to the desired length. Simple and focused on spacing needs.

## src/lib_tui_table.ts

Text table building with three border styles: boxed, compact and plain. Adding a row whose length differs from the column count, or heading alignments that do not match the heading count, stops the program with an error. A plain table can also be shrunk to a screen width by cutting the last column with an ellipsis.

## src/lib_tui_truncate.ts

Trims strings to a given length, either plainly or with an ellipsis. Handles cases where truncation is not needed or disabled. Uses a space and ellipsis for truncated text when specified.

## src/lib_tui_width.ts

Calculates how many terminal columns a piece of text will take, accounting for wide emoji and East Asian characters. Provides a way to truncate plain text to a given column width and append a space plus ellipsis so the result fits exactly, trimming and padding as needed. Uses grapheme segmentation and ANSI-stripping to avoid breaking escape sequences and to count visible columns correctly.

## src/lib_type_guard.ts

Provides simple checks to confirm if a value matches a specific type like boolean, number, or string. Helps ensure data is of the expected type before further processing. Useful for validating inputs or handling unknown data safely.

## src/lib_type_infer.ts

Infers and expands types for objects, ensuring all properties are explicitly included. Handles lowercase conversion for string array properties, mapping them to lowercase keys. Provides utility types for working with dynamic or inferred data structures.
