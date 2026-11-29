// Complaint-route catalogue: static imports so Next bundles the JSON (same
// pattern as lib/ai/forms.ts). Parsed once at load; a bad file throws early.
import type { RouteSuggestion, UiLang } from '../ai/schemas'
import { rankRoutes, toRouteSuggestions } from './rank'
import { ComplaintRoute, type ComplaintCategory } from './schema'
import cpgrams from '../../complaints/tn/central_cpgrams.json'
import gcc from '../../complaints/tn/chennai_corporation_grievance.json'
import metrowater from '../../complaints/tn/chennai_metrowater_complaint.json'
import letter from '../../complaints/tn/general_grievance_letter.json'
import nch from '../../complaints/tn/national_consumer_helpline.json'
import cmHelpline from '../../complaints/tn/tn_cm_helpline.json'
import electricity from '../../complaints/tn/tn_electricity_minnagam.json'
import esevai from '../../complaints/tn/tn_esevai_certificates.json'
import land from '../../complaints/tn/tn_land_records_patta.json'
import police from '../../complaints/tn/tn_police_online_complaint.json'
import ration from '../../complaints/tn/tn_ration_pds.json'
import pension from '../../complaints/tn/tn_social_security_pension.json'

export * from './schema'
export * from './model'
export * from './generalChecklist'
export * from './rank'

export const COMPLAINT_ROUTES: readonly ComplaintRoute[] = [
  cmHelpline, ration, electricity, metrowater, gcc, police, esevai, land, pension, nch, cpgrams, letter,
].map((raw) => ComplaintRoute.parse(raw))

export const FALLBACK_ROUTE_ID = 'general_grievance_letter'

export function getRoute(id: string): ComplaintRoute | undefined {
  return COMPLAINT_ROUTES.find((route) => route.id === id)
}

export function routesByCategory(category: ComplaintCategory): ComplaintRoute[] {
  return COMPLAINT_ROUTES.filter((route) => route.category === category)
}

/** Keyword search (English, Tamil, Tanglish); empty when nothing matches. See rank.ts. */
export function searchRoutes(query: string, limit = 3): ComplaintRoute[] {
  return rankRoutes(query, COMPLAINT_ROUTES, limit).map((hit) => hit.route)
}

/** The offline route suggester: same shape /api/suggest returns in `routes`. */
export function suggestRoutesLocally(text: string, uiLang: UiLang = 'en', limit = 3): RouteSuggestion[] {
  return toRouteSuggestions(rankRoutes(text, COMPLAINT_ROUTES, limit), uiLang)
}
