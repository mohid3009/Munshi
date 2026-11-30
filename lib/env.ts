// Secrets from the environment (server only). A key counts as set only when it has a real
// value: a missing, empty or untouched placeholder from .env.example ("your-gemini-key-here")
// means "key not set", so copying .env.example to .env unedited still shows the key-not-set
// message instead of failing silently on a fake key.
const PLACEHOLDER_RE = /^(your[-_ ]|<.*>$|change[-_ ]?me|replace[-_ ]?me|x{3,}$)/i

export function envKey(name: string): string | undefined {
  const value = process.env[name]?.trim()
  if (!value || PLACEHOLDER_RE.test(value)) return undefined
  return value
}
