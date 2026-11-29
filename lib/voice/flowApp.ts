// Wispr Flow desktop/keyboard adapter (ADR-001).
// Flow types cleaned text into the focused box — no code can do that better
// than keeping the box focused (FR-7). This module only observes bursts and
// holds the setup-card content (FR-5, ER-9).
export const FLOW_SETUP_URL = 'https://wisprflow.ai'

export const FLOW_SETUP_NOTE =
  'Install Wispr Flow, sign in, and press its hotkey while the story box is focused. ' +
  'Flow types the cleaned text straight into the box — the mic button is not needed.'

/**
 * Observe Flow-style typing bursts: Flow inserts text through beforeinput
 * events in quick succession. Returns an unsubscribe function. The workspace
 * debounces with DEBOUNCE_MS, so this is only used to show the active source.
 */
export function detectFlowBursts(element: HTMLElement, onBurst?: () => void): () => void {
  let lastAt = 0
  const handler = (event: Event) => {
    const inputEvent = event as InputEvent
    if (inputEvent.inputType === 'insertText' || inputEvent.inputType === 'insertCompositionText') {
      const now = Date.now()
      if (now - lastAt < 200 && onBurst) onBurst()
      lastAt = now
    }
  }
  element.addEventListener('beforeinput', handler)
  return () => element.removeEventListener('beforeinput', handler)
}

/**
 * Build the Flow dictionary word list (FR-5): dedupe, trim, cap at 100 —
 * Flow's dictionary takes a flat list.
 */
export function buildDictionaryWords(...lists: Array<readonly string[]>): string[] {
  const seen = new Set<string>()
  const words: string[] = []
  for (const list of lists) {
    for (const raw of list) {
      const word = raw.trim()
      if (word === '') continue
      const key = word.toLocaleLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      words.push(word)
      if (words.length >= 100) return words
    }
  }
  return words
}
