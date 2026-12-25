import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

import { parseSnapshot, toCard } from './format'
import { pickTexts } from './i18n'

const shop = {
  appHostPath: 'C:\\dev\\shop\\src\\Shop.AppHost\\Shop.AppHost.csproj',
  dashboardUrl: 'http://localhost:15180/login?t=secret',
  health: 'healthy',
}
const blog = { appHostPath: 'C:\\dev\\blog\\apphost.cs', health: 'no_resources' }

const CELL = {
  plugin: 'aspire-status',
  component: 'BesidePrompt',
  surface: 'terminal',
  props: { maxColumns: 40, floatRows: 8, floatColumns: 40, isWorking: false, view: {} },
} as const

test('makes a card of each state without the token', () => {
  expect(toCard([], 'C:\\x')).toBe(null)
  expect(toCard([shop], 'C:\\x')).toEqual({ level: 'ok', title: 'Shop', detail: 'localhost:15180', isLink: true })
  expect(toCard([{ ...shop, health: 'warning' }], 'C:\\x')?.level).toBe('warning')
  expect(toCard([{ ...shop, health: 'unhealthy' }], 'C:\\x')?.level).toBe('error')
  expect(toCard([blog], 'C:\\x')).toEqual({ level: 'starting', title: 'blog', detail: null, isLink: false })
})

test("prefers this folder's AppHost", () => {
  expect(toCard([blog, shop], 'c:\\dev\\shop')?.title).toBe('Shop +1')
  expect(toCard([blog, shop], 'C:\\dev\\sho')?.title).toBe('blog +1')
})

test('ignores heartbeats and noise', () => {
  expect(parseSnapshot('{"version":1,"type":"heartbeat"}')).toBe(undefined)
  expect(parseSnapshot('oops')).toBe(undefined)
})

test('speaks the chosen language, else the system one, else English', () => {
  expect(pickTexts('auto', 'pt-BR').ok).toBe('saudável')
  expect(pickTexts(undefined, 'en-US').ok).toBe('healthy')
  expect(pickTexts('auto', 'fr-FR').ok).toBe('healthy')
  expect(pickTexts('en', 'pt-BR').ok).toBe('healthy')
})

const RUNS_MS = 10_000
// The kit waits a moment on the running stream at every step.
const SLOW = { timeoutMs: 15_000, options: { language: 'en' } }

/** Stands for the engine and an `aspire ps --follow` that fails after RUNS_MS. */
function engine(on: On) {
  const clock = mock.clock(on)
  const seen = { spawns: 0, opened: [] as unknown[] }
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  on('process.run', (_, e) => {
    seen.opened.push(e.argv)
    return { value: { exitCode: 0, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('process.spawn', async function* () {
    seen.spawns += 1
    // One line in two pieces, as a pipe may cut it.
    const line = JSON.stringify({ type: 'snapshot', appHosts: [shop] }) + '\r\n'
    yield { stream: 'stdout' as const, text: line.slice(0, 40) }
    yield { stream: 'stdout' as const, text: line.slice(40) }
    await clock.sleep(RUNS_MS)
    return { value: { code: 1, signal: null } }
  })
  return { clock, seen }
}

const START = { cwd: 'C:\\x', surface: 'terminal', isInteractive: true } as const

test('draws what the stream says', SLOW, async ($, on) => {
  const { clock } = engine(on)
  await $.session.start(START)
  await clock.advance(0)
  const ui = await $.ui.mount(CELL)
  expect(await ui.find({ type: 'Text', text: /^Aspire · Shop$/, in: 'card' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /● healthy/, in: 'card' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^localhost:15180$/, in: 'card' })).toBeDefined()
  await ui.unmount()
})

test('a click opens the dashboard; a small screen gets no card', SLOW, async ($, on) => {
  const { clock, seen } = engine(on)
  await $.session.start(START)
  await clock.advance(0)
  const ui = await $.ui.mount(CELL)
  await ui.pointer({ type: 'down', x: 2, y: 0, button: 'left' })
  expect(seen.opened).toEqual([['rundll32', 'url.dll,FileProtocolHandler', shop.dashboardUrl]])
  await ui.unmount()

  const small = await $.ui.mount({ ...CELL, props: { ...CELL.props, floatColumns: 20 } })
  expect(await small.find({ type: 'Text', text: /engine/ })).toBeDefined()
  await small.unmount()
})

test('says so when the CLI fails, then retries', { ...SLOW, options: { language: 'pt' } }, async ($, on) => {
  const { clock, seen } = engine(on)
  await $.session.start(START)
  await clock.advance(RUNS_MS)
  const ui = await $.ui.mount(CELL)
  expect(await ui.find({ type: 'Text', text: /comando aspire falhou/, in: 'card' })).toBeDefined()
  await clock.advance(60_000)
  expect(seen.spawns).toBe(2)
  await ui.unmount()
})
