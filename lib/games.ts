/** Pure helpers for the Arcade. No `@/` imports: this module is unit-tested with Node's runner. */

/** The only origin the site will load a game from. */
export const GAMES_ORIGIN = 'https://games.taherfawaz.com'

export type GameAspect = '16:9' | '4:3' | '1:1' | '9:16'

/**
 * Returns the URL to load in the iframe, or null when it does not point at a game
 * build on the games origin: `https://games.taherfawaz.com/<slug>/` or `…/<slug>/index.html`.
 */
export function safePlayUrl(raw: string | undefined | null): string | null {
  if (!raw) return null
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  if (url.origin !== GAMES_ORIGIN || url.username || url.password) return null
  if (!/^\/[a-z0-9-]+\/(index\.html)?$/.test(url.pathname)) return null
  return `${url.origin}${url.pathname}${url.search}`
}

/** CSS aspect-ratio value for a stored aspect; unknown values fall back to 16:9. */
export function aspectRatio(aspect: string | undefined): string {
  const known: Record<GameAspect, string> = { '16:9': '16 / 9', '4:3': '4 / 3', '1:1': '1 / 1', '9:16': '9 / 16' }
  return known[aspect as GameAspect] ?? known['16:9']
}

/** "8.8 MB" style label: one decimal under 10 MB, whole numbers above. Latin digits in both languages, like the rest of the site. */
export function formatSize(mb: number | undefined, locale: 'ar' | 'en'): string | null {
  if (!mb || !Number.isFinite(mb) || mb <= 0) return null
  const n = new Intl.NumberFormat('en', { maximumFractionDigits: mb < 10 ? 1 : 0 }).format(mb)
  return locale === 'ar' ? `${n} ميجابايت` : `${n} MB`
}

/**
 * Messages a game page posts to the site while it loads (see the games repo README):
 * `{ source: 'webminis', game, type: 'progress' | 'ready' | 'error', progress?, message? }`.
 * Anything else, or anything from another origin, is ignored.
 */
export type GameMessage = { type: 'progress'; progress: number } | { type: 'ready' } | { type: 'error'; message?: string }

export function readGameMessage(origin: string, data: unknown): GameMessage | null {
  if (origin !== GAMES_ORIGIN || !data || typeof data !== 'object') return null
  const d = data as { source?: unknown; type?: unknown; progress?: unknown; message?: unknown }
  if (d.source !== 'webminis') return null
  if (d.type === 'ready') return { type: 'ready' }
  if (d.type === 'progress') {
    const p = typeof d.progress === 'number' && Number.isFinite(d.progress) ? Math.min(1, Math.max(0, d.progress)) : 0
    return { type: 'progress', progress: p }
  }
  if (d.type === 'error') return { type: 'error', message: typeof d.message === 'string' ? d.message.slice(0, 200) : undefined }
  return null
}
