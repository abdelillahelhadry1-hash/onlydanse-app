import { isDanceEvent } from "./ingest/taxonomy";

// Email selections are stricter than discovery pages. A mixed wellness event
// is not an email recommendation unless its title explicitly promises dance.
const MIXED_WELLNESS = /\b(?:cacao|breathwork|ceremon(?:y|ies)|cerim[oô]nia|ceremonia|healing|sound bath|medicin(?:e|a) music|spirit animal|heart meditation)\b/i;
const CLEAR_DANCE_TITLE = /\b(?:salsa|bachata|kizomba|semba|tarraxinha|urban\s?kiz|zouk|tango|milonga|swing|lindy|balboa|charleston|ballroom|waltz|foxtrot|ballet|flamenco|samba|forr[oó]|reggaeton|regueton|dancehall|zumba|5rhythms|breakdance|breaking|hip[ -]?hop|k[ -]?pop|pole dance|belly\s?dance|ecstatic dance|dance|dancing|dan[cç]a|baile|bailar)\b/i;

export function isEmailDanceEvent(e: { name: string; description?: string | null }) {
  if (!isDanceEvent(e.name, e.description)) return false;
  return !MIXED_WELLNESS.test(`${e.name} ${e.description ?? ""}`) || CLEAR_DANCE_TITLE.test(e.name);
}
