import 'server-only'
import type { FeedVideo } from './youtube-feed-parser'
import { videoTopic } from './video-library'

/**
 * Full channel archive through the YouTube Data API v3, used when YOUTUBE_API_KEY is set
 * (a server-only key, restricted to the YouTube Data API in Google Cloud). The public feed
 * only lists the ~15 newest uploads; this lists every upload with its view count.
 * Quota: about one unit per 50 videos per refresh, far inside the free 10,000 a day.
 * Returns null on any failure so the caller can fall back to the feed. The key is never logged.
 */
const API = 'https://www.googleapis.com/youtube/v3'
const MAX_PAGES = 20 // 1,000 uploads
export const YOUTUBE_API_REVALIDATE_SECONDS = 3600

const apiKey = () => process.env.YOUTUBE_API_KEY?.trim() || undefined
export const hasYouTubeApiKey = () => Boolean(apiKey())

type PlaylistsPage = { items?: { id?: string; snippet?: { title?: string } }[]; nextPageToken?: string }
type PlaylistPage = { items?: { contentDetails?: { videoId?: string } }[]; nextPageToken?: string }
type ApiVideo = {
  id?: string
  snippet?: { title?: string; description?: string; publishedAt?: string; thumbnails?: Record<string, { url?: string } | undefined> }
  statistics?: { viewCount?: string }
  contentDetails?: { duration?: string }
}

async function get<T>(path: string, params: Record<string, string>): Promise<T | null> {
  const key = apiKey()
  if (!key) return null
  const qs = new URLSearchParams({ ...params, key })
  try {
    const res = await fetch(`${API}/${path}?${qs}`, {
      next: { revalidate: YOUTUBE_API_REVALIDATE_SECONDS, tags: ['youtube'] },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) {
      console.warn(`YouTube Data API ${path} returned HTTP ${res.status}`)
      return null
    }
    return (await res.json()) as T
  } catch (err) {
    console.warn(`YouTube Data API ${path} failed:`, err instanceof Error ? err.name : 'unknown error')
    return null
  }
}

/** Every video ID in a playlist, or null when the playlist can't be read. */
async function playlistIds(playlistId: string): Promise<string[] | null> {
  const ids: string[] = []
  let pageToken: string | undefined
  for (let i = 0; i < MAX_PAGES; i++) {
    const page = await get<PlaylistPage>('playlistItems', { part: 'contentDetails', maxResults: '50', playlistId, ...(pageToken ? { pageToken } : {}) })
    if (!page) return i === 0 ? null : ids
    for (const it of page.items ?? []) if (it.contentDetails?.videoId) ids.push(it.contentDetails.videoId)
    pageToken = page.nextPageToken
    if (!pageToken) break
  }
  return ids
}

/** Topic per video ID, from the channel's playlists (a non-general playlist title wins). */
async function playlistTopics(channelId: string): Promise<Map<string, FeedVideo['topic']>> {
  const topics = new Map<string, FeedVideo['topic']>()
  const lists: { id: string; title: string }[] = []
  let pageToken: string | undefined
  for (let i = 0; i < 4; i++) {
    const page = await get<PlaylistsPage>('playlists', { part: 'snippet', channelId, maxResults: '50', ...(pageToken ? { pageToken } : {}) })
    if (!page) break
    for (const p of page.items ?? []) if (p.id && p.snippet?.title) lists.push({ id: p.id, title: p.snippet.title })
    pageToken = page.nextPageToken
    if (!pageToken) break
  }
  const members = await Promise.all(lists.map(async (l) => ({ topic: videoTopic(l.title), ids: (await playlistIds(l.id)) ?? [] })))
  for (const m of members) if (m.topic !== 'tech') for (const id of m.ids) if (!topics.has(id)) topics.set(id, m.topic)
  return topics
}

/** ISO 8601 duration (PT1M5S) to seconds. */
export function durationSeconds(iso = '') {
  const m = iso.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/)
  if (!m) return undefined
  const [, d = '0', h = '0', min = '0', s = '0'] = m
  return Number(d) * 86400 + Number(h) * 3600 + Number(min) * 60 + Number(s)
}

export async function getChannelArchive(channelId: string): Promise<FeedVideo[] | null> {
  if (!hasYouTubeApiKey()) return null
  const tail = channelId.slice(2)
  // "UU…" lists all uploads; "UUSH…" is YouTube's own list of the channel's Shorts.
  const [all, shorts, topics] = await Promise.all([playlistIds(`UU${tail}`), playlistIds(`UUSH${tail}`), playlistTopics(channelId)])
  if (!all) return null
  const shortIds = shorts ? new Set(shorts) : null

  const videos: FeedVideo[] = []
  for (let i = 0; i < all.length; i += 50) {
    const batch = await get<{ items?: ApiVideo[] }>('videos', { part: 'snippet,statistics,contentDetails', id: all.slice(i, i + 50).join(','), maxResults: '50' })
    if (!batch) return null
    for (const v of batch.items ?? []) {
      if (!v.id || !/^[\w-]{11}$/.test(v.id) || !v.snippet?.title) continue
      // Without the Shorts list, fall back to YouTube's length limit for Shorts (3 minutes).
      const secs = durationSeconds(v.contentDetails?.duration)
      const kind: FeedVideo['kind'] = shortIds ? (shortIds.has(v.id) ? 'short' : 'video') : secs !== undefined && secs <= 180 ? 'short' : 'video'
      const views = v.statistics?.viewCount && /^\d+$/.test(v.statistics.viewCount) ? Number(v.statistics.viewCount) : undefined
      const published = v.snippet.publishedAt && !Number.isNaN(Date.parse(v.snippet.publishedAt)) ? new Date(v.snippet.publishedAt).toISOString() : undefined
      videos.push({
        youtubeId: v.id,
        kind,
        title: v.snippet.title,
        url: kind === 'short' ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`,
        publishedAt: published,
        description: v.snippet.description?.slice(0, 500) || undefined,
        // hqdefault (480×360) matches what the feed gives and what next/image is configured for.
        thumbnailUrl: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
        views,
        topic: topics.get(v.id),
      })
    }
  }
  return videos.sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
}
