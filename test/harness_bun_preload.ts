// Colour is forced on for every test run, so a test about colour checks real escape codes. Without a terminal,
// ansis would leave text plain, and such a test would pass whether or not the colour had been applied. This runs
// before any test file is loaded, which is before ansis reads the environment. Vitest sets the same in its config.
process.env["FORCE_COLOR"] = "3"
