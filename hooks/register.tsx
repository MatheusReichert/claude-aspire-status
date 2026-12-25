import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { parseSnapshot, pickHost, toCard } from './format'
import { pickTexts } from './i18n'

const ARGV = [
  'aspire', 'ps', '--follow', '--format', 'json', '--output', 'snapshot',
  '--nologo', '--non-interactive',
]
const RETRY_MS = 60_000

const WIDTH = 38
const HEIGHT = 4
const LIFT = 1 // a blank row, clear of a /buddy pet's head

const card = atom({ plugin: 'aspire-status', key: 'card' } as const, null, {
  shape: 'card-4',
})

// Holds the login token, so it stays here and out of the session's state.
let dashboardUrl: string | undefined

export const register: Register = (on, options) => {
  const texts = pickTexts(options.language, Intl.DateTimeFormat().resolvedOptions().locale)
  let isWatching = false

  on('session.start', async ($, e, next) => {
    const started = await next(e)
    if (e.isInteractive && !isWatching) {
      isWatching = true
      $.ui.status(undefined) // version 0.1.0 left its line there
      start($, e.cwd)
    }
    return started
  })

  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const shown = await read($, card)
    const { floatRows, floatColumns } = e.props
    // The engine lets a card float over a small area only (40 x 8 cells).
    if (!shown || floatRows < HEIGHT + LIFT || floatColumns < WIDTH) {
      return next(e)
    }

    // Only these two raise this site, and only they draw a Client.
    if (e.surface !== 'terminal' && e.surface !== 'desktop') return next(e)
    const { Box, Client } = $.ui.resolve(e)

    // The cell is 0 wide, so the prompt keeps its room; the card floats from it
    // over the conversation, just above the prompt.
    return (
      <Box width={0}>
        <Box position="absolute" anchor="above" bottom={LIFT} right={0} width={WIDTH} height={HEIGHT}>
          <Client key="card" module="./card.tsx" props={{ ...shown, texts }} width={WIDTH} height={HEIGHT} />
        </Box>
      </Box>
    )
  })

  on('ui.message', { element: 'card' }, async ($, e, next) => {
    if (e.data === 'open' && dashboardUrl && /^https?:\/\//.test(dashboardUrl)) {
      try {
        // Windows' own way to open a URL in the default browser, no shell in between.
        await $.process.run(['rundll32', 'url.dll,FileProtocolHandler', dashboardUrl])
      } catch {
        $.ui.toast(texts.openFailed)
      }
    }
    return next(e)
  })
}

/** Watches in the background; once the mod is unloaded its last write is refused. */
function start($: EngineInterface, cwd: string): void {
  watch($, cwd).catch(() => {})
}

/** Follows the CLI for the session's life; the engine kills it on unload. */
async function watch($: EngineInterface, cwd: string): Promise<void> {
  let hasFailed = false
  try {
    const child = $.process.spawn({ argv: ARGV })
    let rest = ''
    for await (const { stream, text } of child) {
      if (stream !== 'stdout') continue
      const lines = (rest + text).split('\n')
      rest = lines.pop() ?? ''
      for (const line of lines) {
        const hosts = parseSnapshot(line)
        if (!hosts) continue
        dashboardUrl = pickHost(hosts, cwd)?.dashboardUrl
        await update($, card, () => toCard(hosts, cwd))
      }
    }
    hasFailed = (await child.result).code !== 0
  } catch {
    hasFailed = true
  }
  dashboardUrl = undefined
  await update($, card, () =>
    hasFailed
      ? { level: 'offline' as const, title: 'CLI', detail: null, isLink: false }
      : null,
  )
  $.clock.after(RETRY_MS, () => start($, cwd))
}
