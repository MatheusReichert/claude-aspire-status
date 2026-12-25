export type Level = 'ok' | 'warning' | 'error' | 'starting' | 'offline'

/** What the widget draws. */
export type Card = {
  level: Level
  title: string
  detail: string
  /** Whether a dashboard is up, for a click to open. */
  isLink: boolean
}

declare module 'claude-code' {
  interface PluginState {
    'aspire-status': { card: Shaped<Card | null> }
  }
}
