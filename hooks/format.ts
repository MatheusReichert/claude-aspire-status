import type { Card, Level } from '../types'

export type AppHost = {
  appHostPath: string
  dashboardUrl?: string
  health?: string
}

const LEVELS: Record<string, Level> = {
  healthy: 'ok',
  warning: 'warning',
  unhealthy: 'error',
}

const normalize = (path: string) =>
  path.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase()

/** The AppHosts of one line of `aspire ps --follow`, undefined for any other line. */
export function parseSnapshot(line: string): AppHost[] | undefined {
  try {
    const event = JSON.parse(line)
    return event?.type === 'snapshot' && Array.isArray(event.appHosts)
      ? event.appHosts
      : undefined
  } catch {
    return undefined
  }
}

/** The AppHost to show: this session's folder's own wins over the others running. */
export function pickHost(hosts: AppHost[], cwd: string): AppHost | undefined {
  const root = `${normalize(cwd)}/`
  return hosts.find(one => normalize(one.appHostPath).startsWith(root)) ?? hosts[0]
}

/** The card to draw; null (no widget) when no AppHost runs. */
export function toCard(hosts: AppHost[], cwd: string): Card | null {
  const host = pickHost(hosts, cwd)
  if (!host) return null

  const parts = host.appHostPath.split(/[\\/]/)
  const file = parts.pop() ?? ''
  // A file-based AppHost (apphost.cs, apphost.ts) is named by its folder.
  const name = /^apphost\.\w+$/i.test(file)
    ? (parts.pop() ?? file)
    : file.replace(/\.\w+proj$/i, '').replace(/\.AppHost$/i, '')
  const more = hosts.length > 1 ? ` +${hosts.length - 1}` : ''

  // The address alone: the URL carries the login token.
  const address = host.dashboardUrl?.match(/^https?:\/\/([^/]+)/)?.[1]

  return {
    level: LEVELS[host.health ?? ''] ?? 'starting',
    title: name + more,
    detail: address ?? 'aguardando dashboard',
    isLink: address !== undefined,
  }
}
