// The checklist shown for a chosen route. Official items come from the route
// data; a group the route leaves empty falls back to GENERAL_CHECKLIST, which
// the UI must label as general guidance, never as an official requirement.
// Translations are drafts (translationReviewed: false, like the routes).
import type { ComplaintRoute } from './schema'

export type ChecklistDetail = ComplaintRoute['requiredDetails'][number]
export type ChecklistDocument = ComplaintRoute['documents'][number]

export interface ChecklistSection<T> {
  items: T[]
  /** true: from GENERAL_CHECKLIST, not from the department's page. */
  generalGuidance: boolean
}

export interface RouteChecklist {
  details: ChecklistSection<ChecklistDetail>
  documents: ChecklistSection<ChecklistDocument>
}

export const GENERAL_CHECKLIST = {
  generalGuidance: true as const,
  translationReviewed: false,
  details: [
    {
      key: 'name_contact',
      label: { en: 'Your name and mobile number', ta: 'உங்கள் பெயர் மற்றும் கைபேசி எண்', hi: 'आपका नाम और मोबाइल नंबर' },
    },
    {
      key: 'address_location',
      label: { en: 'Address or exact location of the problem', ta: 'முகவரி அல்லது பிரச்சினை உள்ள சரியான இடம்', hi: 'पता या समस्या की सही जगह' },
    },
    {
      key: 'account_number',
      label: { en: 'Account, card or consumer number, if you have one', ta: 'கணக்கு, அட்டை அல்லது நுகர்வோர் எண் (இருந்தால்)', hi: 'खाता, कार्ड या उपभोक्ता संख्या (अगर हो)' },
    },
    {
      key: 'dates',
      label: { en: 'When it started, and dates of earlier complaints', ta: 'எப்போது தொடங்கியது, முந்தைய புகார்களின் தேதிகள்', hi: 'कब शुरू हुआ, और पिछली शिकायतों की तारीखें' },
    },
  ] satisfies ChecklistDetail[],
  documents: [
    {
      label: { en: 'Photos of the problem', ta: 'பிரச்சினையின் புகைப்படங்கள்', hi: 'समस्या की फ़ोटो' },
      required: false,
    },
    {
      label: { en: 'Bills, receipts or earlier complaint numbers', ta: 'கட்டணச் சீட்டுகள், ரசீதுகள் அல்லது முந்தைய புகார் எண்கள்', hi: 'बिल, रसीदें या पिछली शिकायत संख्या' },
      required: false,
    },
  ] satisfies ChecklistDocument[],
}

/** Official items per group when the route lists any; general guidance otherwise. */
export function checklistForRoute(route: Pick<ComplaintRoute, 'requiredDetails' | 'documents'>): RouteChecklist {
  const official = <T,>(items: T[], general: T[]): ChecklistSection<T> =>
    items.length > 0 ? { items, generalGuidance: false } : { items: general, generalGuidance: true }
  return {
    details: official(route.requiredDetails, GENERAL_CHECKLIST.details),
    documents: official(route.documents, GENERAL_CHECKLIST.documents),
  }
}

/** Stable key for a document item (documents have no key in the route data). */
export function documentKey(index: number): string {
  return `doc_${index}`
}
