import { describe, expect, it } from 'vitest'
import {
  resolve,
  confirmValue,
  corrected,
  askMissing,
  lengthError,
  heardRepeat,
  printConfirm,
  printReady,
  contradiction,
  spacedDigits,
} from '../lib/readback/templates'

// Templates are passed in; lib holds no locale strings. The fixture below is
// the Hindi wording from the PRD (journey section 6, ER-4, ER-5, ER-6).
const hi = {
  confirmValue: '{label} {value} लिखा। सही है?',
  corrected: '{label} {value} किया। सही है?',
  askMissing: '{label} बताइए।',
  lengthError: '{label} में {got} अंक आए, {want} चाहिए। दोबारा बताइए।',
  heardRepeat: 'मैंने इतना सुना: {text}। कृपया दोबारा बोलिए।',
  printConfirm: 'एक चीज़ बाकी: {label}। फिर भी प्रिंट करें?',
  printReady: 'फ़ॉर्म तैयार है।',
  contradiction: "पहले '{prev}' कहा था, अब '{now}'। कौन सा सही है?",
}

describe('resolve', () => {
  it('replaces placeholders (PRD 9.5 corrected example)', () => {
    expect(resolve('{label} {value} किया। सही है?', { label: 'नाम', value: 'राम देई' })).toBe(
      'नाम राम देई किया। सही है?',
    )
  })

  it('replaces every occurrence of a repeated placeholder', () => {
    expect(resolve('{label} और {label}', { label: 'ज़िला' })).toBe('ज़िला और ज़िला')
  })

  it('stringifies number params', () => {
    expect(resolve('{got}/{want}', { got: 9, want: 10 })).toBe('9/10')
  })

  it('leaves unknown placeholders untouched', () => {
    expect(resolve('{label} {missing}', { label: 'a' })).toBe('a {missing}')
  })

  it('passes through text without placeholders', () => {
    expect(resolve('फ़ॉर्म तैयार है।', {})).toBe('फ़ॉर्म तैयार है।')
  })
})

describe('buildSay helpers against the Hindi PRD fixture', () => {
  it('confirmValue reads numbers digit by digit (journey step 5, FR-21)', () => {
    expect(confirmValue(hi.confirmValue, 'मोबाइल', '9876543210')).toBe(
      'मोबाइल 9 8 7 6 5 4 3 2 1 0 लिखा। सही है?',
    )
  })

  it('confirmValue passes names through unchanged', () => {
    expect(confirmValue(hi.confirmValue, 'नाम', 'राम देई')).toBe('नाम राम देई लिखा। सही है?')
  })

  it('corrected matches the PRD example (journey step 5c, 9.5 say)', () => {
    expect(corrected(hi.corrected, 'नाम', 'राम देई')).toBe('नाम राम देई किया। सही है?')
  })

  it('corrected also reads corrected numbers digit by digit (journey step 5b)', () => {
    expect(corrected(hi.corrected, 'मोबाइल', '9876543219')).toBe(
      'मोबाइल 9 8 7 6 5 4 3 2 1 9 किया। सही है?',
    )
  })

  it('askMissing asks for the next missing field (FR-20)', () => {
    expect(askMissing(hi.askMissing, 'मोबाइल नंबर')).toBe('मोबाइल नंबर बताइए।')
  })

  it('lengthError matches ER-5', () => {
    expect(lengthError(hi.lengthError, 'मोबाइल', 9, 10)).toBe(
      'मोबाइल में 9 अंक आए, 10 चाहिए। दोबारा बताइए।',
    )
  })

  it('heardRepeat matches ER-6', () => {
    expect(heardRepeat(hi.heardRepeat, 'राम देई पेंशन')).toBe(
      'मैंने इतना सुना: राम देई पेंशन। कृपया दोबारा बोलिए।',
    )
  })

  it('printConfirm matches journey step 7 with a missing required field', () => {
    expect(printConfirm(hi.printConfirm, 'ज़िला')).toBe('एक चीज़ बाकी: ज़िला। फिर भी प्रिंट करें?')
  })

  it('printReady matches journey step 7', () => {
    expect(printReady(hi.printReady)).toBe('फ़ॉर्म तैयार है।')
  })

  it('contradiction matches ER-4', () => {
    expect(contradiction(hi.contradiction, 'सराय', 'सरैया')).toBe(
      "पहले 'सराय' कहा था, अब 'सरैया'। कौन सा सही है?",
    )
  })
})

describe('spacedDigits (FR-21)', () => {
  it('spaces a full number', () => {
    expect(spacedDigits('9876543210')).toBe('9 8 7 6 5 4 3 2 1 0')
  })

  it('spaces a partial number', () => {
    expect(spacedDigits('98')).toBe('9 8')
  })

  it('returns an empty string unchanged', () => {
    expect(spacedDigits('')).toBe('')
  })

  it('passes non-digit text through', () => {
    expect(spacedDigits('राम देई')).toBe('राम देई')
  })
})
