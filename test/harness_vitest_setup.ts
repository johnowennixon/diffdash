import {afterAll} from "vitest"

import {cleanup_signals_detach} from "../src/lib_cleanup.js"

// Vitest ends each fork worker with SIGTERM once its file has finished, so a
// worker that loaded lib_cleanup would report “Handling SIGTERM signal…” into
// the run. Detaching the handler after the file’s tests lets the signal end the
// worker silently.
afterAll(cleanup_signals_detach)
