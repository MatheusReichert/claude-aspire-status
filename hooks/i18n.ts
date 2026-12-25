import type { Level } from '../types'

const en = {
  ok: 'healthy',
  warning: 'warning',
  error: 'unhealthy',
  starting: 'starting',
  offline: 'offline',
  open: 'open',
  noDashboard: 'waiting for the dashboard',
  cliFailed: 'the aspire command failed',
  openFailed: "Couldn't open the Aspire dashboard",
}

/** Every text the mod shows. A new language is one more entry in TEXTS. */
export type Texts = typeof en & Record<Level, string>

const pt: Texts = {
  ok: 'saudável',
  warning: 'atenção',
  error: 'com falha',
  starting: 'iniciando',
  offline: 'offline',
  open: 'abrir',
  noDashboard: 'aguardando dashboard',
  cliFailed: 'comando aspire falhou',
  openFailed: 'Não consegui abrir o dashboard do Aspire',
}

const TEXTS: Record<string, Texts> = { en, pt }

/** The texts of the language chosen in the options, else the system's, else English. */
export function pickTexts(option: unknown, locale: string): Texts {
  const wanted = typeof option === 'string' && option !== 'auto' ? option : locale
  return TEXTS[wanted.slice(0, 2).toLowerCase()] ?? en
}
