# Software Architecture Document

## 1. Introduction and Goals

- **Purpose:** This document details the architecture of DiffDash, a TypeScript command-line tool that generates commit messages for staged changes using Large Language Models (LLMs). It serves as a reference for developers, maintainers, and stakeholders to understand the system's design and implementation.

- **Context:** DiffDash is a standalone tool that integrates with Git repositories to streamline the commit workflow. It analyzes staged changes, generates a descriptive commit message using LLMs, and facilitates the creation of well-documented commits. The tool operates in a command-line environment and interfaces with various LLM providers.

- **Architectural Goals and Constraints:**
  - **Quality Attributes:**
    - Performance: Minimize latency during startup and LLM API calls
    - Usability: Provide intuitive CLI with clear feedback and error messages
    - Maintainability: Follow a modular design with clear separation of concerns
    - Extensibility: Support multiple LLM providers with a unified interface
    - Reliability: Handle errors gracefully and provide recovery suggestions
  - **Constraints:**
    - Must operate in Node.js environment (v22+)
    - Must be written in TypeScript with strict type checking
    - Must adhere to coding style guidelines defined in planning/coding_style_guide.md
    - Must work with Git repositories using simple-git library
    - Must integrate with LLM providers through Vercel AI SDK

## 2. Architectural Overview

- **High-Level View:**

  ```text
  +------------------+     +---------------------+     +------------------+
  |                  |     |                     |     |                  |
  | Configuration    +---->+ Core Application    +---->+ Git Operations   |
  | (Args and Files) |     | (Workflow Control)  |     | (simple-git)     |
  |                  |     |                     |     |                  |
  +------------------+     +---------------------+     +------------------+
                                 |         ^
                                 v         |
  +------------------+     +---------------------+     +------------------+
  |                  |     |                     |     |                  |
  | Message          +<--->+ LLM Integration     +<--->+ User Interaction |
  | Validation       |     | (API Communication) |     | (Confirmation)   |
  |                  |     |                     |     |                  |
  +------------------+     +---------------------+     +------------------+
  ```

- **Architectural Style and Patterns:**
  - **Modular Monolith:** The application follows a modular design with separate libraries for specific functionalities, organized in a single deployment unit. This architecture was chosen for simplicity, ease of development, and minimal operational complexity while maintaining good separation of concerns.

  - **Plain Functions in Modules:** Following the coding style guide, the code is written in a simple imperative style as named functions grouped into modules, with a class only where one is clearly needed (such as `Duration`). Helpers take explicit inputs and return values, while the phases in lib_diffdash_sequence perform the side effects.

  - **Facade Pattern:** Complex subsystems (Git operations, LLM integration) are wrapped in simplified interfaces to provide a unified API for the core application.

  - **Single Configuration Object:** Command-line arguments, environment variables and the optional configuration files are resolved once, at startup, into a single DiffDashConfig object that every later phase reads.

  - **Pipeline Pattern:** The main application workflow follows a sequence of distinct phases (open repository, add changes, show status, generate message, commit changes, push to remote) forming a processing pipeline.

## 3. Component Descriptions

- **Configuration**
  - **Configuration Assembly (lib_diffdash_config)**
    - **Responsibility:** Combines command-line arguments, environment variables and the optional user-level and project-level `.diffdash.json5` files into a single DiffDashConfig object. Also handles `--version` and `--llm-list`, which exit once they have printed.
    - **Interfaces:** Exports `diffdash_config_get()`, which returns a DiffDashConfig object.
    - **Dependencies:** lib_tool_config for the configuration files, lib_diffdash_cli for argument parsing, lib_diffdash_llm for the default model, and lib_llm_config for LLM-specific configuration.
    - **Ordering:** The configuration files are read before the arguments are parsed, so that `--help` can name the model and the language a run would use and where each choice came from. Their `env` entries are then applied to the process environment before any LLM configuration checks which API keys are available.
    - **Key Technologies:** TypeScript, zod for validating the configuration files.

  - **Argument Parsing (lib_diffdash_cli)**
    - **Responsibility:** Declares DiffDash’s command-line options and parses them.
    - **Interfaces:** Exports `diffdash_cli_parse()`, which takes the description of the default model for the help text.
    - **Dependencies:** lib_cli, a typed schema layer over the argparse library.
    - **Key Technologies:** argparse.

  - **Configuration Files (lib_tool_config)**
    - **Responsibility:** Reads a tool’s user-level file from the home directory and its project-level file from the top level of the Git repository, or from the current directory outside a repository. A missing file counts as empty, and a file that fails to parse or validate aborts the run. The same library serves other tools.
    - **Interfaces:** Functions to read both files, to pick a single value with the project file winning, to merge records key by key with the project file winning, to concatenate lists with the user file’s items first, and to resolve a default from an environment variable, then a configuration file, then a built-in value.
    - **Dependencies:** lib_json5 for parsing and a zod schema supplied by the caller.
    - **Key Technologies:** JSON5, zod.

  - **Default Model (lib_diffdash_llm)**
    - **Responsibility:** Lists the models DiffDash offers and resolves the default model.
    - **Interfaces:** Exports `diffdash_llm_model_default_get()`, which takes the model from `DIFFDASH_LLM_MODEL`, then from the configuration files, then from the built-in default, and reports which source supplied it.
    - **Dependencies:** lib_tool_config, lib_llm_model.
    - **Key Technologies:** Configuration management.

- **Core Application Flow (lib_diffdash_sequence)**
  - **Responsibility:** Orchestrates the overall workflow of the application through a sequence of phases: open, add, status, generate (including the secret check), commit and push.
  - **Interfaces:** Exports `diffdash_sequence_normal()` for the usual run, `diffdash_sequence_output()` for `--just-output`, and `diffdash_sequence_compare()` for `--llm-compare`. The entry point `diffdash.ts` chooses one of them.
  - **Dependencies:** Depends on Git utilities, message generation, secret checking, and user interaction components.
  - **Key Technologies:** Async/await, modular function composition.

- **Git Operations**
  - **Git Repository Access (lib_git_simple_open)**
    - **Responsibility:** Opens the Git repository and checks that it is usable.
    - **Interfaces:** Functions to open the repository, to refuse a bare repository, and to refuse a repository with merge conflicts.
    - **Dependencies:** simple-git library.
    - **Key Technologies:** Git commands, promise-based API.

  - **Staged Changes Handler (lib_git_simple_staging)**
    - **Responsibility:** Manages operations related to Git's staging area.
    - **Interfaces:** Functions to check for changes, generate diffs, and create commits.
    - **Dependencies:** simple-git library.
    - **Key Technologies:** Git diff command, staging operations.

- **Message Generation System**
  - **Secret Check (lib_secret_check)**
    - **Responsibility:** Scans the staged diff for likely secrets before any of it reaches an LLM, redacts them by default, and can ask the user to approve them.
    - **Interfaces:** Functions to identify, approve and redact secret-like substrings, and to describe the redactions.
    - **Dependencies:** magic-regexp, and lib_tui_confirm for approval.
    - **Key Technologies:** Pattern matching.

  - **Commit Message Generator (lib_git_message_generate)**
    - **Responsibility:** Builds the prompts within the model’s context window and generates a commit message as plain text from every model, including those that offer structured JSON output, because a structured reply can be well-formed JSON and still be cut short or empty.
    - **Interfaces:** Exports `git_message_build_prompts()` and `git_message_generate_result()`, which returns the generated text or the error, with the time taken.
    - **Dependencies:** LLM chat module, prompt construction, message repair and validation.
    - **Key Technologies:** Prompt engineering, message formatting.

  - **Message Schema (lib_git_message_schema)**
    - **Responsibility:** Defines the structured form of a commit message and formats it as text. Message generation no longer uses it, but it is kept as a shared library.
    - **Interfaces:** A zod schema and a formatting function.
    - **Dependencies:** zod.
    - **Key Technologies:** Structured LLM output.

  - **Message Decoration (lib_diffdash_add)**
    - **Responsibility:** Adds the optional prefix or suffix to the summary line, the optional issue key in square brackets ahead of them, and the footer naming DiffDash, its version and the model used.
    - **Interfaces:** `diffdash_add_prefix_or_suffix()`, `diffdash_add_issue()` and `diffdash_add_footer()`.
    - **Dependencies:** lib_git_message_issue, lib_llm_config.
    - **Key Technologies:** String formatting.

  - **Prompt Construction (lib_git_message_prompt)**
    - **Responsibility:** Builds system and user prompts for LLM interaction.
    - **Interfaces:** Functions to create structured prompts with diff information.
    - **Dependencies:** None.
    - **Key Technologies:** String formatting, prompt engineering.

  - **Message Repair (lib_git_message_repair)**
    - **Responsibility:** Repairs a generated message where nothing the model wrote is lost: trailing whitespace, blank lines among the bullets, empty bullets and `*` bullets, a missing full stop on the summary, and a missing blank line between the summary and a first bullet placed straight under it, and a bullet holding several sentences is split into one bullet per sentence. It counts each kind of repair.
    - **Interfaces:** `git_message_repair()` returns the repaired message and the counts, and `git_message_repair_describe()` turns the counts into phrases such as “split 2 bullets”.
    - **Dependencies:** lib_git_message_sentence.
    - **Key Technologies:** String processing.

  - **Sentence Rules (lib_git_message_sentence)**
    - **Responsibility:** Decides where one sentence ends and the next begins, at a full stop, exclamation mark or question mark followed by a space and a capital letter, never inside a backtick code span, and whether a text ends a sentence.
    - **Interfaces:** `git_message_sentence_split()` and `git_message_sentence_is_ended()`.
    - **Dependencies:** None.
    - **Key Technologies:** String processing.

  - **Message Validation (lib_git_message_validate)**
    - **Responsibility:** Validates repaired messages against format rules: length limits, a summary line, a blank line, and bullets that each end a sentence. A rejection names the offending line.
    - **Interfaces:** Functions to return a validation result, or to abort when a message fails.
    - **Dependencies:** lib_git_message_sentence.
    - **Key Technologies:** String processing, validation rules.

- **LLM Integration**
  - **LLM Communication (lib_llm_chat)**
    - **Responsibility:** Handles communication with LLM providers.
    - **Interfaces:** Exports `llm_chat_generate_text()`, `llm_chat_generate_text_result()` and `llm_chat_generate_object()`.
    - **Dependencies:** Vercel AI SDK, LLM provider configurations.
    - **Key Technologies:** API communication, response handling.

  - **LLM Configuration (lib_llm_config, lib_llm_access, lib_llm_api, lib_llm_model)**
    - **Responsibility:** Holds the catalogue of models, builds the configuration for a chosen model, and retrieves the API key for its provider.
    - **Interfaces:** `llm_config_get()` for one model and `llm_config_get_all()` for every model with an available key, less any `--llm-excludes`, as `--llm-compare` needs.
    - **Dependencies:** Each provider’s API key comes from its conventional environment variable, which an `env` entry in a configuration file may have set, and otherwise from the credential store in `~/.credentials`.
    - **Key Technologies:** Configuration management.

- **User Interaction**
  - **Message Display (lib_git_message_display)**
    - **Responsibility:** Presents generated commit messages to users.
    - **Interfaces:** `git_message_display()`.
    - **Dependencies:** Terminal UI components.
    - **Key Technologies:** Terminal formatting, text presentation.

  - **User Confirmation (lib_tui_confirm)**
    - **Responsibility:** Obtains user confirmation for actions.
    - **Interfaces:** `tui_confirm()` for yes/no prompts.
    - **Dependencies:** @inquirer/prompts.
    - **Key Technologies:** Interactive prompts, user input handling.

- **Utility Libraries**
  - **Error Handling (lib_abort)**
    - **Responsibility:** Manages graceful termination with error messages.
    - **Interfaces:** Functions to abort execution with formatted errors.
    - **Dependencies:** Terminal output.
    - **Key Technologies:** Error formatting, process termination.

  - **Terminal Output (lib_tell, lib_ansi)**
    - **Responsibility:** Provides formatted terminal output with colors and styling.
    - **Interfaces:** Functions for different message types (info, warning, error).
    - **Dependencies:** None.
    - **Key Technologies:** ANSI escape sequences, text formatting.

## 4. Data Architecture

- **Data Flow:**
  1. **Configuration Data:** The optional user-level and project-level `.diffdash.json5` files, environment variables and command-line arguments are combined into a structured DiffDashConfig object.
  2. **Git Repository Data:** Staged changes information (diffstat, detailed diff) is extracted from Git.
  3. **Secret Check:** Likely secrets are redacted from the diff unless the user opts out.
  4. **Prompt Data:** Git data, any extra prompt lines from the configuration files, and the chosen language are formatted into prompts for LLM processing.
  5. **LLM Response Data:** Generated text from the LLM is validated and decorated with the prefix, suffix and footer to form a commit message.
  6. **User Input Data:** Confirmation choices determine workflow progression.
  7. **Commit Message Data:** Final formatted message flows to Git commit operation.

- **Data Storage:**
  - The application operates primarily with in-memory data and does not persist information beyond Git's standard commits.
  - It reads the optional configuration files but never writes them. No database is used.
  - All state is either ephemeral (during a single execution) or handled by Git.

- **Data Model:**
  - **DiffDashConfig:** Structured representation of user-provided configuration and defaults.
  - **ToolConfigFiles:** The parsed user-level and project-level configuration files, each with the path it came from.
  - **GitMessagePromptInputs:** Contains the diffstat, diff, extra prompts and language for prompt generation.
  - **GitMessageGenerateResult:** The generated text or the error from one LLM call, with the time taken.
  - **GitMessageValidateResult:** Whether a commit message passed validation, and the reason when it did not.

## 5. Interface Architecture

- **External Interfaces:**
  - **Git Interface:** Communicates with Git repositories through the simple-git library.
  - **LLM Provider APIs:** Interfaces with Anthropic, DeepSeek, Google Gemini, OpenAI, and OpenRouter through the Vercel AI SDK.
  - **Environment Variables:** Reads API keys and `DIFFDASH_LLM_MODEL` from environment variables.
  - **Configuration Files:** Reads the optional user-level `~/.diffdash.json5` and the project-level `.diffdash.json5` at the top level of the repository. They hold `env` entries, which override the real environment, a default `language`, a default `llm_model`, and `extra_prompts` lines.
  - **Credential Store:** Falls back to `~/.credentials` for an API key that is not in the environment.

- **User Interface:**
  - **Command-Line Arguments:** Primary method for behavior control on each run. A `--llm-model` argument overrides any model set in the environment or the configuration files.
  - **Configuration Files:** Persistent defaults for the model, the language, the API keys and extra prompt lines.
  - **Interactive Prompts:** Yes/no confirmation dialogs for key decision points.
  - **Formatted Output:** Color-coded, structured terminal output for different message types.
  - **Message Display:** Formatted presentation of generated commit messages.

- **Internal Interfaces:**
  - **Module Interfaces:** Clear function exports with explicit TypeScript typing.
  - **Configuration Object:** Structured DiffDashConfig passed between components.
  - **Function Parameters:** Destructured objects for complex parameter sets.
  - **Error Propagation:** Consistent error handling and propagation patterns.

## 6. Deployment Architecture

- **Deployment Diagram:**

  ```text
  +------------------------------------------------+
  |                                                |
  |  User's Local Environment                      |
  |                                                |
  |  +------------------------------------------+  |
  |  |                                          |  |
  |  |  DiffDash CLI Application                |  |
  |  |  (Node.js Runtime)                       |  |
  |  |                                          |  |
  |  +------------------+--------------------+  |  |       +---------------+
  |                     |                       |  |       |               |
  |  +------------------v--------------------+  |  |       | LLM Provider  |
  |  |                                       |  |  |       | APIs          |
  |  |  Local Git Repository                 |  |  +------>+  - Anthropic  |
  |  |                                       |  |          |  - DeepSeek   |
  |  +------------------+--------------------+  |          |  - Google     |
  |                     |                       |          |  - OpenAI     |
  |                     |                       |          |  - OpenRouter |
  |  +------------------v--------------------+  |          |               |
  |  |                                       |  |          +---------------+
  |  |  Remote Git Repository (Optional)     |  |
  |  |                                       |  |
  |  +---------------------------------------+  |
  |                                             |
  +---------------------------------------------+
  ```

- **Distribution:**
  - DiffDash is published to npm and runs under Node.js.
  - The build also compiles standalone executables with Bun for Linux on x64 and ARM and for macOS on ARM, written to `out/` rather than `dist/` so that they are never published to npm. They serve machines whose Node.js is older than DiffDash requires.

- **Scalability and Availability Considerations:**
  - The application is designed as a single-user tool running locally, so traditional scaling is not a primary concern.
  - Availability depends on external service (LLM API) uptime and network connectivity.
  - The application handles API failures gracefully with informative error messages.
  - For scenarios with limited connectivity, future versions could incorporate local caching strategies.

## 7. Security Architecture

- **Key Security Principles:**
  - **API Key Management:** API keys are read from environment variables, from an `env` entry in a configuration file, or from the credential store, and are never hard-coded. The user-level configuration file sits outside every repository, so a key kept there can never be committed.
  - **Secret Redaction:** Likely secrets are redacted from the diff before it is sent to an LLM.
  - **Repository Safety:** Validation checks ensure operations only run on valid Git repositories.
  - **LLM Prompt Safety:** Careful prompt construction to avoid exposing sensitive information.
  - **User Confirmation:** Critical operations require explicit user confirmation.
  - **Error Exposure:** Error messages provide useful information without exposing sensitive details.
  - **Git Hook Integration:** Support for --no-verify flag provides flexibility with pre-existing hook setups.

## 8. Quality Attributes Considerations

- **Performance:**
  - The application prioritizes startup performance by minimizing dependencies.
  - Git commands are run through simple-git, which starts a `git` process for each command.
  - Prompt construction is optimized to minimize LLM token usage while providing sufficient context.
  - The application uses asynchronous patterns to avoid blocking operations.
  - Trade-off: The application's performance is inherently bounded by LLM API response times.

- **Usability:**
  - Comprehensive error messages guide users when problems occur.
  - Color coding differentiates message types (info, warning, error, success).
  - Interactive confirmation prompts have sensible defaults (yes/no).
  - Command-line arguments follow a consistent pattern with clear help text.
  - Progress indicators clarify the current operation and sequence.
  - Trade-off: The application prioritizes clarity over conciseness in its messaging.

- **Maintainability:**
  - Modular design with single-responsibility libraries.
  - Consistent function naming conventions (snake_case per coding_style_guide.md).
  - Strict TypeScript typing with explicit return types.
  - Clear separation between Git operations, LLM interaction, and user interface.
  - Regular code formatting through Biome.
  - Trade-off: More files and interfaces to maintain but with clearer boundaries.

- **Extensibility:**
  - Support for multiple LLM providers through a unified interface.
  - Provider-specific details encapsulated in configuration modules.
  - Modular prompt construction allows for customization.
  - Configuration structure designed for future additions.
  - Trade-off: Some complexity in provider abstraction for the benefit of flexibility.

- **Reliability:**
  - Comprehensive validation of repository state before operations.
  - A message that fails validation is generated again, up to two more times, before the run gives up, so an occasional format slip does not leave the changes staged and uncommitted.
  - An optional `--fallback` message is used when generation fails, or validation fails after those retries, so an automated caller always gets a commit.
  - Graceful handling of API failures with informative messages.
  - User confirmation as a safeguard for critical operations.
  - Trade-off: Multiple validation steps add slight overhead but improve robustness.

## 9. Key Architectural Decisions and Rationale

- **Modular Monolith Architecture**
  - **Decision:** Implement as a modular monolith rather than microservices or a more complex architecture.
  - **Context:** The application needs to run as a command-line tool on users' local machines.
  - **Alternatives Considered:** More loosely coupled service-based architecture with separate processes.
  - **Rationale:** A modular monolith provides the benefits of clear separation of concerns while avoiding the complexity of inter-process communication and deployment overhead. It's well-suited for a CLI tool that runs as a single process with a clear linear workflow.

- **Vercel AI SDK for LLM Integration**
  - **Decision:** Use the Vercel AI SDK as an abstraction layer for LLM provider APIs.
  - **Context:** The application needs to support multiple LLM providers with different APIs.
  - **Alternatives Considered:** Direct API calls to each provider; custom abstraction layer.
  - **Rationale:** The Vercel AI SDK provides a unified interface for multiple providers, reducing code duplication and simplifying the addition of new providers. It handles streaming, prompt formatting, and response parsing consistently across providers.

- **simple-git for Git Operations**
  - **Decision:** Use the simple-git library for Git repository interaction.
  - **Context:** The application needs to interact with Git repositories for various operations.
  - **Alternatives Considered:** Direct command execution via child_process; libgit2 bindings.
  - **Rationale:** simple-git provides a clean Promise-based API that aligns well with the async/await patterns used throughout the codebase. It abstracts away the complexities of Git command syntax and output parsing while remaining lightweight and focused.

- **Simple Imperative Style**
  - **Decision:** Write plain named functions with explicit inputs and outputs, grouped into modules, rather than classes or more complex functional programming.
  - **Context:** The codebase needs to be maintainable and testable, and shares many of its libraries with other projects.
  - **Alternatives Considered:** More object-oriented approach with classes and methods; a more thoroughly functional style.
  - **Rationale:** Simple functions are easy to reason about, test, and refactor, and modules replace singleton classes. The coding style guide sets this out for all of the shared code.

- **Multi-Phase Workflow**
  - **Decision:** Structure the application flow as distinct phases (open, add, commit, push).
  - **Context:** The commit message generation process involves several discrete steps.
  - **Alternatives Considered:** Monolithic workflow function; event-based architecture.
  - **Rationale:** Breaking the workflow into phases creates clearer responsibility boundaries and makes the code more maintainable. Each phase has a specific purpose and can be tested independently. The linear sequence aligns well with Git's natural commit workflow.

- **Interactive Confirmation by Default**
  - **Decision:** Require user confirmation for critical actions with automation flags for bypassing.
  - **Context:** Creating commits and pushing changes are significant operations that should be deliberate.
  - **Alternatives Considered:** Always automatic; automation preferences in the configuration files, which in practice hold only `env` entries, a default model, a default language and extra prompt lines, so automation is always chosen by flags on each run.
  - **Rationale:** Requiring explicit confirmation by default prevents accidental commits or pushes while still providing automation options for users who want them. This balances safety with convenience and gives users control over their workflow.

- **Combined Diffstat and Detailed Diff**
  - **Decision:** Include both a summary diffstat and detailed diff in the LLM prompt.
  - **Context:** LLMs need adequate context to generate meaningful commit messages.
  - **Alternatives Considered:** Diffstat only; detailed diff only; file content snapshots.
  - **Rationale:** Providing both diffstat (for high-level overview) and detailed diff (for specific changes) gives the LLM sufficient context to understand both the scope and details of changes. This approach has proven to produce higher quality messages based on experimentation.

- **Strict Message Validation**
  - **Decision:** Repair the shapes of a generated message that can be fixed without losing anything, validate the result, and generate again, up to two more times, while it fails. Refuse to commit a message that fails a third time, unless a `--fallback` message was given, in which case that is committed instead.
  - **Context:** LLM outputs can sometimes deviate from desired format or quality standards. Some deviations, such as blank lines between bullets or several sentences in one bullet, are harmless to fix, while others, such as an unbulleted closing paragraph, can not be fixed without guessing what the model meant.
  - **Alternatives Considered:** No validation; manual user editing only; repairing every malformed message, including turning an unbulleted line into a bullet or dropping it; rejecting without a retry; a single retry.
  - **Rationale:** Repairing only what loses nothing keeps every word the model wrote, and validation catches the rest. Two retries recover from an occasional slip, which is costly when the run aborts, without hiding a model that habitually breaks the format, since every retry is announced. The compare mode does not retry, and notes each model’s repairs under its message, so a model’s raw habits stay visible when choosing between models. A failed run leaves the staged changes untouched, so it can simply be run again, while the fallback gives automated callers a commit even when the LLM fails.

- **Layered Configuration Files**
  - **Decision:** Read two optional `.diffdash.json5` files, one at user level and one at project level, through the shared lib_tool_config library.
  - **Context:** Some settings, such as API keys and the preferred model, apply to every run, while a repository may want its own model or extra prompt lines.
  - **Precedence:** The project file wins over the user file for single values and `env` entries, and `extra_prompts` lines are concatenated with the user file’s first. The model comes from `--llm-model`, then `DIFFDASH_LLM_MODEL`, then the configuration files, then the built-in default. The language comes from `--language`, then the configuration files, then plain English. The `env` entries override the real environment.
  - **Rationale:** A key kept in the user-level file can never be committed. Sharing lib_tool_config with other tools keeps their configuration behaviour the same.

## 10. Glossary and Terminology

- **CLI:** Command Line Interface, the text-based interface through which users interact with DiffDash.
- **Diffstat:** A summary of the changes in a Git diff, showing files changed and lines added/removed.
- **Diff:** Detailed representation of changes between files, showing exact lines added, modified, or deleted.
- **LLM:** Large Language Model, an AI model trained on vast text data to generate human-like text responses.
- **Staged Changes:** Files that have been added to Git's staging area (index) for inclusion in the next commit.
- **API Key:** A secret token used to authenticate with an LLM provider's API.
- **Configuration File:** An optional `.diffdash.json5` file, at user level in the home directory or at project level at the top of the repository, holding persistent settings.
- **Prompt:** Carefully constructed text input sent to an LLM to guide its response generation.
- **Monolith:** A software architectural style where all components are part of a single deployable unit.
- **Module:** A distinct unit of code with clear responsibilities and interfaces.
- **Facade:** A design pattern that provides a simplified interface to a complex subsystem.
