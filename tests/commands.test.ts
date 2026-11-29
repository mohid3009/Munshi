import { describe, expect, it } from 'vitest'
import { parseCommand } from '../lib/commands/parser'

// PRD 9.4 command table, matched on the whole input after normalisation.
// Whole-input match → intent; "no" + more words → { intent: 'correction' };
// anything else → null (sent to the AI).

describe('yes', () => {
  const cases = [
    'haan',
    'haan haan',
    'haan ji',
    'haanji',
    'ha',
    'ji',
    'sahi hai',
    'sahi hai ji',
    'sahi',
    'theek hai',
    'theek hai ji',
    'theek',
    'yes',
    'हाँ',
    'हां',
    'हाँ जी',
    'जी',
    'सही है',
    'ठीक है',
    'ठीक है जी',
    'جی',
    'ہاں',
    'صحیح ہے',
    'haan!',
    '  Ji  ',
    'Haan',
  ]
  for (const input of cases) {
    it(JSON.stringify(input), () => {
      expect(parseCommand(input)).toBe('yes')
    })
  }
})

describe('no', () => {
  const cases = [
    'nahi',
    'nahi nahi',
    'nahin',
    'galat',
    'no',
    'नहीं',
    'नहीं नहीं',
    'गलत',
    'نہیں',
    'غلط',
    'Nahi',
    'जी नहीं',
    'haan nahi',
  ]
  for (const input of cases) {
    it(JSON.stringify(input), () => {
      expect(parseCommand(input)).toBe('no')
    })
  }
})

describe('print', () => {
  const cases = [
    'print karo',
    'chhaap do',
    'प्रिंट करो',
    'छाप दो',
    'پرنٹ کرو',
    'Print karo',
    'प्रिंट करो।',
  ]
  for (const input of cases) {
    it(JSON.stringify(input), () => {
      expect(parseCommand(input)).toBe('print')
    })
  }
})

describe('new', () => {
  const cases = ['naya', 'agla', 'नया', 'अगला', 'نیا', 'Naya']
  for (const input of cases) {
    it(JSON.stringify(input), () => {
      expect(parseCommand(input)).toBe('new')
    })
  }
})

describe('changeForm', () => {
  const cases = [
    'form badlo',
    'doosra form',
    'फ़ॉर्म बदलो',
    'दूसरा फ़ॉर्म',
    'फ\u093Cॉर्म बदलो', // decomposed nukta
  ]
  for (const input of cases) {
    it(JSON.stringify(input), () => {
      expect(parseCommand(input)).toBe('changeForm')
    })
  }
})

describe('undo', () => {
  const cases = [
    'wapas karo',
    'pichla hatao',
    'undo',
    'वापस करो',
    'पिछला हटाओ',
  ]
  for (const input of cases) {
    it(JSON.stringify(input), () => {
      expect(parseCommand(input)).toBe('undo')
    })
  }
})

describe('stop', () => {
  const cases = ['ruko', 'chup', 'bas', 'रुको', 'बस', 'روکو', 'بس']
  for (const input of cases) {
    it(JSON.stringify(input), () => {
      expect(parseCommand(input)).toBe('stop')
    })
  }
})

describe('corrections ("no" followed by more words → /api/fill)', () => {
  const cases = [
    'nahi, paanch mahine',
    'nahi nahi, paanch mahine',
    'no, ram devi',
    'nahi bijli wala form',
    'नहीं, पाँच महीने',
    'nahin, dobara',
    'Nahi, aakhri do ek nau',
  ]
  for (const input of cases) {
    it(JSON.stringify(input), () => {
      expect(parseCommand(input)).toEqual({ intent: 'correction' })
    })
  }
})

describe('false positives — nothing matches, so no AI call is skipped', () => {
  const cases = [
    'hanuman',
    'north',
    'basti',
    'basically',
    'jahaan',
    'sahitya',
    'pandrah',
    '',
    '   ',
    '???',
    'naya form',
    'agla form',
    'haan bhai',
    'print', // only "print karo" / "chhaap do" are commands
    'hai', // the copula is a connector, never a command on its own
  ]
  for (const input of cases) {
    it(JSON.stringify(input), () => {
      expect(parseCommand(input)).toBeNull()
    })
  }

  it('a longer mix of yes-words stays yes', () => {
    expect(parseCommand('theek hai ji haan')).toBe('yes')
  })

  it('commands survive punctuation and case', () => {
    expect(parseCommand('RUKO!')).toBe('stop')
    expect(parseCommand('wapas karo...')).toBe('undo')
  })
})
