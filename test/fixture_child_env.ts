// The environment a test hands to a program it starts, before the test adds keys of its own.
//
// Only the keys named here are copied from the test’s own environment, so a child can depend on the caller’s
// shell only through this list. Everything else stays out by default: colour settings, which the test runner
// forces for its own tests, TELL_ settings, which change the messages under test, GIT_ variables set by a Git
// hook, and credentials, which could let a child reach a real service.
//
// A test never sets FORCE_COLOR or NO_COLOR for its child either. With neither set, a child writes plain text
// to the pipe it is given. Setting both is no remedy: ansis lets FORCE_COLOR win, argparse lets NO_COLOR win,
// and Node warns on stderr.
const FIXTURE_CHILD_ENV_ALLOWED_KEYS = [
  // Where programs find their configuration, unless the test gives a scratch home
  "HOME",
  // The locale, which sets how text is sorted and encoded
  "LANG",
  // The user name, which some programs check before they run
  "LOGNAME",
  "USER",
  // Where programs and the tools they start are found
  "PATH",
  // The shell that runs package scripts and other command lines
  "SHELL",
  // Where temporary files go
  "TMPDIR",
  // The time zone, which sets how local times are shown
  "TZ",
]

export function fixture_child_env_inherited(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {}

  for (const key of FIXTURE_CHILD_ENV_ALLOWED_KEYS) {
    const value = process.env[key]

    if (value !== undefined) {
      env[key] = value
    }
  }

  return env
}
