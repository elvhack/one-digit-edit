import en from './en.json'
import fr from './fr.json'

export type Locale = 'en' | 'fr'
export type Messages = typeof en
export const defaultLocale: Locale = 'en'
export const dictionaries: Record<Locale, Messages> = { en, fr }

export function format(message: string, values: Record<string, string | number>) {
  return message.replace(/\{(\w+)\}/g, (key, name: string) => String(values[name] ?? key))
}

export function dateLabel(iso: string, locale: Locale, short = false) {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: short ? 'short' : 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso))
}
