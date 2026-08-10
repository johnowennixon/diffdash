# Source Files

## Programs

### src/diffdash.ts

Provides a command-line interface for managing Git commits with AI assistance. Handles version checks, model listings, and sequence comparisons. Formats output with colored text and silent mode options.

## Libraries

### src/lib_abort.ts

Provides ways to stop a program with warnings or errors. Formats messages with colors for clarity. Always exits the process after displaying the message.

### src/lib_ansi.ts

Provides tools to add colors and styles to text in the terminal. Offers functions to make text bold, dim, italic, or colored in various shades. Also includes a way to remove ANSI color codes from text.

### src/lib_char_box.ts

Provides a constant for the Unicode heavy horizontal box drawing character. The character can be used to create visual dividers or borders in text-based interfaces. This single constant is part of what appears to be a collection of box-drawing characters for text formatting.

### src/lib_char_control.ts

Defines common control-character constants and a function to clean hidden formatting from text. Removes a set of invisible or bidirectional Unicode characters from a string so they do not remain in stored data. Uses a single empty-string value to replace matches and returns the cleaned text.

### src/lib_char_digit.ts

Provides string representations of the digits from 0 to 9 as named constants. Makes code more readable by allowing developers to reference digit characters by name instead of using string literals. Helps maintain consistency when working with digit characters throughout an application.

### src/lib_char_empty.ts

Provides a constant for an empty string. Helps avoid magic strings in code. Can be imported wherever an empty string literal is needed.

### src/lib_char_punctuation.ts

Provides named constants for common punctuation and special characters. Makes code more readable by replacing literal character use with descriptive variable names. Helps prevent typos and improves maintainability when working with special characters in string operations.

### src/lib_char_smart.ts

Provides functions to normalize smart quotation marks and dashes by converting them to their simpler equivalents. Exports constants for left and right double and single quotation marks along with em and en dashes. Offers two main operations: one to replace smart dashes with standard hyphens, and another to convert all smart quotation marks back to plain straight quotes.

### src/lib_cli.ts

Defines a system for creating and parsing command-line interfaces with various argument types such as strings, integers, booleans, choices, lists, and nested groups. Supports building argument schemas, adding them to parsers, and parsing user input into typed results. Includes utilities for handling argument options, predicates, and mutually exclusive groups.

### src/lib_datetime.ts

Utility routines for creating and formatting date and time values in UTC and local time. It parses ISO date strings and compact numeric timestamps, produces ISO-style strings and filename-safe timestamps, and provides helpers for getting the current time plus or minus days or hours. It validates full-date inputs and will abort with an error message when a supplied date is not a real calendar date.

### src/lib_debug.ts

Provides a way to manage and control debugging channels for different parts of an application. Allows enabling or disabling specific debug channels based on environment variables. Offers functions to inspect and log objects with optional names and conditional checks.

### src/lib_diffdash_add.ts

Provides a way to modify Git commit messages by adding prefixes or suffixes to the first line. Adds a footer with details like the program name, version, timestamp, and model used. Works with plain text messages and ensures proper formatting with line breaks.

### src/lib_diffdash_cli.ts

Provides options for controlling how Git commit messages are generated and handled. Supports adding prefixes or suffixes to messages and automating Git actions like staging, committing, and pushing. Includes debugging features for inspecting inputs and outputs when working with large language models.

### src/lib_diffdash_config.ts

Reads and merges optional user and project configuration values for DiffDash into a single runtime configuration object. It loads a JSON5 config file from the home directory and the current project, applies any environment entries, resolves language and LLM settings from CLI inputs and available model details, and prepares flags and options used by the program. It also handles version and model-list CLI commands, enables debug channels, and returns the assembled configuration.

### src/lib_diffdash_llm.ts

Provides a list of supported LLM models and their default or fallback options. Exposes details and choices for these models to be used elsewhere. Relies on environment variables to set the default model if specified.

### src/lib_diffdash_sequence.ts

Handles the sequence of steps for managing Git commits and changes. Provides options to add, preview, commit, and push changes with various configurations. Supports comparing different commit message generation models before finalizing.

### src/lib_duration.ts

Measures time intervals with high precision using system timers. Provides methods to start, stop, and calculate durations in nanoseconds, seconds, or milliseconds. Supports both exact and rounded values for convenience.

### src/lib_enabled.ts

Converts string values like \"0\", \"1\", \"true\", or \"false\" into a boolean, with a fallback option. Handles environment variables by checking their string values against common boolean representations. Ignores case and supports custom defaults for missing or invalid inputs.

### src/lib_env.ts

Provides utilities for working with environment variables. Handles fetching values with fallbacks or errors if missing. Allows setting new values in the environment.

### src/lib_error.ts

Provides ways to handle errors in a simple and flexible manner. Logs errors to the console or ignores them silently. Converts errors to readable text and can abort execution with a custom message.

### src/lib_file_io.ts

Reads and writes files in both binary and text formats. Handles file operations synchronously for simplicity. Uses Node.js file system methods under the hood.

### src/lib_file_is.ts

Checks if a given path is a directory, file, socket, or executable. Handles errors gracefully by returning false if the check fails. Uses the filesystem to verify the type or permissions of the path.

### src/lib_file_path.ts

Simple helpers for working with file paths and the home directory. They return common path pieces like the system delimiter, joined paths, the last path segment, the parent directory, the file extension, whether a path is absolute, an absolute version of a given path, the current user home directory, and a path relative to a base directory. The functions directly wrap Node's path and os behavior and do not add extra logic.

### src/lib_git_message_display.ts

Displays Git commit messages in a formatted block with optional titles and separators. Uses a helper to center titles and pad lines for visual clarity. Relies on an external function to output the formatted content.

### src/lib_git_message_generate.ts

Generates Git commit messages using a language model, either in structured or unstructured format. Handles errors and tracks the time taken for the process. Returns the generated message or an error if something goes wrong.

### src/lib_git_message_prompt.ts

Provides prompts for generating Git commit messages in a conversational style. Formats the output as either structured JSON or unstructured text based on user preference. Includes reminders about Git diff syntax and guidelines for writing clear, concise messages.

### src/lib_git_message_schema.ts

Provides a way to structure and validate Git commit messages. Defines a schema for a summary line and additional details. Formats the message with proper spacing and bullet points for extra lines.

### src/lib_git_message_validate.ts

Checks if a Git commit message meets specific formatting rules. Ensures the message is not too short or too long and follows a structured format with bullet points. Reports validation failures with clear reasons for rejection.

### src/lib_git_simple_open.ts

Provides helpers to open and check a git repository using a lightweight git library. Ensures the given path is resolved to an absolute path, opens the repository, and reports if the path is not inside a non-bare git tree. Also offers checks that refuse to operate when the repository is bare or when there are merge conflicts.

### src/lib_git_simple_staging.ts

Checks for staged and unstaged changes in a Git repository. Stages all changes and retrieves details about staged differences. Creates commits and pushes changes to a remote repository with optional verification.

### src/lib_inspect.ts

Provides a way to convert objects into formatted strings for inspection. Uses Node.js's built-in inspection tool with customizable depth and colors. Helps debug complex objects by showing their structure clearly.

### src/lib_json5.ts

Parses JSON5-formatted text into a JavaScript object. Uses the JSON5 library to handle relaxed syntax rules. Does not include any additional features beyond basic parsing.

### src/lib_language.ts

A list of languages with their codes and names is provided for reference. A function is included to get the name of a language when given its code, and it stops with an error if the code is not found. The file supports language code validation and name retrieval in a straightforward way.

### src/lib_llm_access.ts

Provides utilities to check if access to a language model is available and to get the necessary access details. Handles different API codes and keys based on model details and environment settings. Ensures that required environment variables are set or raises an error otherwise.

### src/lib_llm_api.ts

Handles different large language model (LLM) API providers by mapping API codes to their key environment variables and connection methods. Provides a way to retrieve API keys from environment variables and to instantiate language model clients using those keys. Includes error handling for unknown or unsupported API codes.

### src/lib_llm_chat.ts

Handles text and object generation using large language models with configurable parameters. Supports prompts, optional tools, and timeout controls while providing debugging information. Throws errors if the model's step count is outside expected bounds.

### src/lib_llm_config.ts

Handles configuration related to language models by gathering and organizing details like model name, API code, and access keys. Supports retrieving configurations for a specific model or all available models, considering exclusions and routing preferences. Provides a way to display information about the chosen model and its API source.

### src/lib_llm_list.ts

Displays a table of language model details with columns for name, context window size, input cost, and output cost. Prices are shown in dollars per million tokens and aligned neatly for easy reading. Includes notes about price accuracy and encourages users to verify with their provider.

### src/lib_llm_model.ts

Details about many language models are listed with their names, API codes, context sizes, and costs. Functions are provided to get details for given model names, list model name choices, and find a detail entry by model name. Errors are raised if an unknown model name is requested.

### src/lib_llm_results.ts

Provides a way to show a summary of results from multiple language model responses. It sorts the results by time taken and displays warnings for any errors found. It then shows details like model name, time, token usage, and provider information for successful responses.

### src/lib_llm_tokens.ts

Estimates the number of tokens in a given text based on its length. Provides debug information about token usage including text length, estimated tokens, and their ratio when debugging is enabled. Helps track token consumption related to a language model configuration.

### src/lib_package.ts

Provides the name and version of the program from the package.json file. Handles scoped package names by removing the scope prefix. Returns default values if the name or version are missing.

### src/lib_parse_number.ts

Converts strings to numbers or undefined if the input is empty or undefined. Handles both integers and floating-point values. Provides simple parsing with no additional formatting or validation.

### src/lib_secret_check.ts

Scans text for likely secret data and marks where to hide it. It looks for explicit secret markers, known token patterns, and long suspicious letter/digit segments while skipping lines with URLs or explicit not-secret notes. It can ask the user to approve findings interactively and can return a redacted version of the text with a list of redacted strings.

### src/lib_stdio_write.ts

Writes text reliably to the process standard streams by handling partial writes and transient errors. It converts messages to bytes and loops until all bytes are written, retrying on temporary EAGAIN errors so nothing is silently lost. It provides simple helpers for writing to stdout and stderr, with optional linefeed appending.

### src/lib_tell.ts

Provides colored output for messages with optional timestamps. Supports different message types like errors, warnings, and success notifications. Silently ignores messages if configured or outputs them to standard error.

### src/lib_text.ts

Provides tools for splitting and joining text into lines, handling empty lines gracefully. Filters lines based on patterns, either keeping or removing matches. Uses simple operations to process text without modifying the original content.

### src/lib_tui_block.ts

Creates a bordered block of text with optional title and padding. Centers the title if provided and surrounds the content with separator lines. Uses a simple layout to make the content stand out visually.

### src/lib_tui_confirm.ts

Provides a way to ask for a yes or no confirmation from the user in a terminal interface. Accepts a message and a default boolean value to guide the user input. Returns a boolean based on whether the user confirms with yes or no.

### src/lib_tui_justify.ts

A set of small text layout tools for terminal display. The file aligns, pads, truncates, and centers text to fit a given column width while taking ANSI colour codes into account so visible columns line up correctly. It offers left, right, centre, and zero-padding behaviors and can optionally truncate with or without an ellipsis.

### src/lib_tui_none.ts

Provides a way to handle undefined or null values by replacing them with a dash. Works with strings, numbers, or empty values. Simple and focused on clean output formatting.

### src/lib_tui_number.ts

Formats numbers for display with commas and money values. Handles rounding and splits money into units and cents. Uses helper functions for formatting but does not define them itself.

### src/lib_tui_quote.ts

Provides ways to wrap text in different types of quotes or brackets. Supports plain and smart quotes, round and square brackets, angle brackets, and backticks. Each function takes a string and returns it wrapped in the chosen symbol.

### src/lib_tui_repeat.ts

Provides a way to create strings filled with spaces. Uses a helper to pad an empty string to the desired length. Simple and focused on spacing needs.

### src/lib_tui_table.ts

Creates formatted tables for terminal output with optional bold headings. Adds rows to the table and converts it to a string for display. Uses a third-party library for table styling and formatting.

### src/lib_tui_truncate.ts

Trims strings to a given length, either plainly or with an ellipsis. Handles cases where truncation is not needed or disabled. Uses a space and ellipsis for truncated text when specified.

### src/lib_type_infer.ts

Infers and expands types for objects, ensuring all properties are explicitly included. Handles lowercase conversion for string array properties, mapping them to lowercase keys. Provides utility types for working with dynamic or inferred data structures.
