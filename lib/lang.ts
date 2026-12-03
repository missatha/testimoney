/**
 * Current UI language, readable from plain functions (lib/*), the browser, and API routes.
 * The browser sets it through LangProvider; API routes set it from the request body.
 */
export type Lang = 'en' | 'id';

let current: Lang = 'en';
export function getLang(): Lang {
  return current;
}
export function setLang(l: Lang) {
  current = l === 'id' ? 'id' : 'en';
}
/** Pick text by current language: tr('Hello', 'Halo'). */
export function tr(en: string, id: string): string {
  return current === 'id' ? id : en;
}
/** Number formatting that follows the language (decimal comma in Indonesian). */
export function num(x: number, digits = 0): string {
  return x.toLocaleString(current === 'id' ? 'id-ID' : 'en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
