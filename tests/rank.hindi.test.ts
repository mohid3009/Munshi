// Keyword ranker: Hindi (Devanagari) and Hinglish complaints, voice-transcript noise, false-positive guards.
import { describe, expect, it } from 'vitest'
import { COMPLAINT_ROUTES, rankRoutes } from '../lib/complaints'

const top = (text: string, n = 3) => rankRoutes(text, COMPLAINT_ROUTES, n).map((h) => h.route.id)

const CASES: [string, string][] = [
  ['थोड़े दिन से मेरे गांव में पानी नहीं आ रहा है।', 'chennai_metrowater_complaint'],
  ['थोड़े दिन से मेरे गांव में पानी नहीं आ रहा है।', 'tn_cm_helpline'],
  ['थोडे दिन से मेरे गाँव में पानी नहीं आ रहा है', 'chennai_metrowater_complaint'],
  ['नल में पानी नहीं आता  ।', 'chennai_metrowater_complaint'],
  ['पेयजल की समस्या है, टैंकर नहीं आया!', 'chennai_metrowater_complaint'],
  ['सीवर का पानी सड़क पर बह रहा है।', 'chennai_metrowater_complaint'],
  ['gaon mein paani nahi aa raha', 'chennai_metrowater_complaint'],
  ['gaon mein paani nahi aa raha', 'tn_cm_helpline'],
  ['हमारे घर बिजली नहीं आ रही है।', 'tn_electricity_minnagam'],
  ['बिजली का बिल गलत आया है', 'tn_electricity_minnagam'],
  ['मीटर खराब है और ट्रांसफार्मर जल गया', 'tn_electricity_minnagam'],
  ['bijli ka bill galat aaya hai', 'tn_electricity_minnagam'],
  ['राशन कार्ड में नाम गलत है।', 'tn_ration_pds'],
  ['राशन दुकान वाला राशन नहीं दे रहा', 'tn_ration_pds'],
  ['ration card mein naam galat hai', 'tn_ration_pds'],
  ['मेरी पेंशन बंद हो गई है।', 'tn_social_security_pension'],
  ['वृद्धावस्था पेंशन नहीं मिली', 'tn_social_security_pension'],
  ['विधवा पेंशन तीन महीने से नहीं आई', 'tn_social_security_pension'],
  ['मेरी पेन्शन बन्द है', 'tn_social_security_pension'],
  ['pension band ho gayi', 'tn_social_security_pension'],
  ['पुलिस ने एफआईआर नहीं लिखी।', 'tn_police_online_complaint'],
  ['थाना में रिपोर्ट नहीं ली गई', 'tn_police_online_complaint'],
  ['मोबाइल की चोरी हो गई', 'tn_police_online_complaint'],
  ['मेरे पट्टा में नाम बदलना है', 'tn_land_records_patta'],
  ['जमीन के कागज़ में गलती है', 'tn_land_records_patta'],
  ['जाति प्रमाण पत्र नहीं बन रहा है।', 'tn_esevai_certificates'],
  ['आय प्रमाण पत्र में देरी हो रही है', 'tn_esevai_certificates'],
  ['सड़क पर गड्ढा है', 'chennai_corporation_grievance'],
  ['गली में कचरा पड़ा है, नाली बंद है', 'chennai_corporation_grievance'],
  ['उपभोक्ता हूँ, दुकानदार ने धोखा दिया और रिफंड नहीं दिया', 'national_consumer_helpline'],
  ['रिफंड नहीं मिला', 'national_consumer_helpline'],
  ['मुख्यमंत्री हेल्पलाइन पर शिकायत करनी है', 'tn_cm_helpline'],
  ['सरकारी दफ्तर में कोई सुनवाई नहीं हो रही', 'tn_cm_helpline'],
]

describe('rankRoutes: Hindi and Hinglish', () => {
  it.each(CASES)('%s -> %s', (text, routeId) => {
    expect(top(text, 3)).toContain(routeId)
  })

  it('does not match a bill keyword inside बिलकुल (whole-word Devanagari)', () => {
    expect(top('मुझे बिलकुल समझ नहीं आया')).not.toContain('tn_electricity_minnagam')
  })

  it('returns nothing for unrelated text', () => {
    expect(top('आज मौसम बहुत अच्छा है')).toEqual([])
    expect(top('kal cricket match dekhenge')).toEqual([])
  })

  it('keeps English, Tanglish and Tamil matching', () => {
    expect(top('current illa 3 naala')).toContain('tn_electricity_minnagam')
    expect(top('மின்சாரம் இல்லை')).toContain('tn_electricity_minnagam')
    expect(top('no water since monday')).toContain('chennai_metrowater_complaint')
  })
})

describe('spelling variants', () => {
  it('count once and show once', () => {
    const hit = rankRoutes('मेरे गांव में पानी नहीं', COMPLAINT_ROUTES, 5).find((h) => h.route.id === 'tn_cm_helpline')
    expect(hit?.matched).toEqual(['गांव'])
    expect(hit?.score).toBe(1)
  })
})
