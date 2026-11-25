import {abort_with_error} from "./lib_abort.js"
import {COMMA, SPACE} from "./lib_char_punctuation.js"
import type {LlmApiCode} from "./lib_llm_api.js"
import {llm_api_get_api_key, llm_api_get_api_key_env} from "./lib_llm_api.js"
import type {LlmModelDetail, LlmModelRoute} from "./lib_llm_model.js"
import {llm_model_find_detail} from "./lib_llm_model.js"
import {tui_quote_smart_single as qss} from "./lib_tui_quote.js"

export type LlmAccess = {
  llm_model_code: string
  llm_api_code: LlmApiCode
  llm_api_key: string
  provider_options: LlmModelRoute["provider_options"]
}

// The routes are tried in order, and the first whose provider key is present is the one used. A
// route is passed over only for a missing key: one whose key is present but refused, or whose
// account can not pay, is still chosen, and the request then fails rather than falling back
export function llm_access_choose(detail: LlmModelDetail): LlmAccess | null {
  for (const route of detail.routes) {
    const {llm_api_code, llm_model_code, provider_options} = route

    const llm_api_key = llm_api_get_api_key(llm_api_code)

    if (llm_api_key !== null) {
      return {llm_model_code, llm_api_code, llm_api_key, provider_options}
    }
  }

  return null
}

// The include and exclude filters compare a provider name with the route that would actually be
// used, so they select by the provider that will be called and billed
export function llm_access_available({
  llm_model_details,
  llm_model_name,
  llm_include,
  llm_excludes,
}: {
  llm_model_details: Array<LlmModelDetail>
  llm_model_name: string
  llm_include?: string
  llm_excludes?: Array<string>
}): boolean {
  const detail = llm_model_find_detail({llm_model_details, llm_model_name})

  const access = llm_access_choose(detail)

  if (access === null) {
    return false
  }

  const {llm_api_code} = access

  if (llm_include) {
    if (!(llm_include === llm_api_code || llm_model_name.includes(llm_include))) {
      return false
    }
  }

  if (llm_excludes) {
    for (const llm_exclude of llm_excludes) {
      if (llm_exclude === llm_api_code || llm_model_name.includes(llm_exclude)) {
        return false
      }
    }
  }

  return true
}

export function llm_access_get({
  llm_model_details,
  llm_model_name,
}: {
  llm_model_details: Array<LlmModelDetail>
  llm_model_name: string
}): LlmAccess {
  const detail = llm_model_find_detail({llm_model_details, llm_model_name})

  const access = llm_access_choose(detail)

  if (access === null) {
    const env_names = detail.routes.map((route) => qss(llm_api_get_api_key_env(route.llm_api_code)))
    const variables = env_names.length === 1 ? "environment variable" : "one of the environment variables"

    abort_with_error(`Please set ${variables} ${env_names.join(COMMA + SPACE)}`)
  }

  return access
}
