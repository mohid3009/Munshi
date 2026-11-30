// Provider switch (ADR-002): one interface, three free providers.
// LLM_PROVIDER picks the primary; the others are fallbacks when configured.
import { geminiProvider } from './gemini'
import { groqProvider } from './groq'
import { ollamaProvider } from './ollama'
import { LlmError, type CompleteJsonParams, type LlmProvider } from './types'
import { envKey } from '../../env'

export { LlmError, TIMEOUT_MS } from './types'
export type { CompleteJsonParams, LlmErrorCode, LlmProvider } from './types'

export const PROVIDER_ORDER = ['gemini', 'groq', 'ollama'] as const
export type ProviderName = (typeof PROVIDER_ORDER)[number]

const PROVIDERS: Record<ProviderName, LlmProvider> = {
  gemini: geminiProvider,
  groq: groqProvider,
  ollama: ollamaProvider,
}

/** The configured provider, defaulting to Gemini. Unknown names fall back to Gemini. */
export function providerName(): ProviderName {
  const raw = process.env.LLM_PROVIDER?.trim().toLowerCase()
  return raw === 'groq' || raw === 'ollama' ? raw : 'gemini'
}

/** True when the provider has the credentials it needs (ADR-005). */
export function isProviderConfigured(name: ProviderName): boolean {
  if (name === 'gemini') return Boolean(envKey('GEMINI_API_KEY'))
  if (name === 'groq') return Boolean(envKey('GROQ_API_KEY'))
  return Boolean(process.env.OLLAMA_URL?.trim())
}

/** True when at least one provider in the chain can run (ADR-005 key banner). */
export function isConfigured(): boolean {
  return PROVIDER_ORDER.some(isProviderConfigured)
}

export function getProvider(name: ProviderName = providerName()): LlmProvider {
  return PROVIDERS[name]
}

/**
 * Ask the primary provider, falling back to the next configured provider when
 * one returns invalid JSON or an upstream error (ADR-002). A missing key is not
 * an error worth retrying on the same provider, so it moves straight down the
 * chain; when nothing is configured the typed `key_not_set` error surfaces.
 */
export async function completeJson(params: CompleteJsonParams): Promise<unknown> {
  const primary = providerName()
  const chain: ProviderName[] = [primary, ...PROVIDER_ORDER.filter((name) => name !== primary)]
  let lastError: LlmError | null = null

  for (const name of chain) {
    if (!isProviderConfigured(name)) continue
    try {
      return await getProvider(name).completeJson(params)
    } catch (error) {
      const typed = error instanceof LlmError ? error : new LlmError('upstream')
      if (typed.code === 'key_not_set') continue
      lastError = typed
    }
  }

  throw lastError ?? new LlmError('key_not_set')
}
