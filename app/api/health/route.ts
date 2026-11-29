/**
 * Health endpoint used by the Compose healthcheck (ADR-007).
 * Reports which upstreams are configured — never echoes key values.
 *
 * `dynamic` so env vars are evaluated at request time, not baked in at
 * build time (the container may get its env from compose `env_file`).
 */
export const dynamic = 'force-dynamic'

export async function GET() {
  const provider = process.env.LLM_PROVIDER?.trim() || 'gemini'

  const llm =
    provider === 'ollama'
      ? Boolean(process.env.OLLAMA_URL)
      : provider === 'groq'
        ? Boolean(process.env.GROQ_API_KEY)
        : Boolean(process.env.GEMINI_API_KEY)

  return Response.json({
    llm,
    llmProvider: provider,
    wisprApi: Boolean(process.env.WISPR_API_KEY),
  })
}
