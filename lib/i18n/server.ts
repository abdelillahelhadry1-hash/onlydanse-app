// Server-side language resolution: the visitor's choice rides in a plain
// cookie so both server and client components render the same language.
import { cookies } from "next/headers";
import { DEFAULT_LANG, isLang, LANG_COOKIE, type Lang } from "./index";

export function getLang(): Lang {
  try {
    const v = cookies().get(LANG_COOKIE)?.value;
    return isLang(v) ? v : DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
}
