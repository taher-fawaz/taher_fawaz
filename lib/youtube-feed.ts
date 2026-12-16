import 'server-only'
import { isChannelId, parseYouTubeFeed, type FeedParseResult, type FeedVideo } from './youtube-feed-parser'
import { combineFeeds, videoTopic } from './video-library'
import { getChannelArchive } from './youtube-api'

/**
 * Videos from the channel's public Atom feeds (no API key needed): the channel feed plus one
 * feed per playlist. Limitation: each feed lists only its ~15 newest entries, so the playlists
 * are what bring older course videos (and their view counts) onto the site. With
 * YOUTUBE_API_KEY set, the Data API lists the whole channel and every playlist instead.
 */
export type FeedStatus = 'not-configured' | 'invalid-config' | 'ok' | 'unavailable'
/** `complete` is true when the list is the whole channel (Data API), false for the public feeds. */
export type ChannelFeed = { status: FeedStatus; videos: FeedVideo[]; channelUrl?: string; complete?: boolean }

/** Refresh at most every 30 minutes; pages using it are regenerated in the background (ISR). */
export const YOUTUBE_REVALIDATE_SECONDS = 1800

export const youtubeChannelId = process.env.YOUTUBE_CHANNEL_ID?.trim() || undefined

/**
 * Public playlists on the channel. A playlist's title decides the topic of its videos
 * (the Flutter and Dart courses land under Flutter). Override with YOUTUBE_PLAYLIST_IDS
 * (comma-separated) when playlists are added; the Data API path finds them on its own.
 */
const DEFAULT_PLAYLISTS = [
  'PLwh7kNcuahad4FDIIHhZKM0KMvj651ilH', // Flutter course
  'PLwh7kNcuahacoFIqM6B0hkNZBa8VG2Vw0', // Dart course
  'PLwh7kNcuahack4jn9-nlnLJzIr5thaqyi', // الخلاصة (short explainers)
]
function playlistIds() {
  const fromEnv = (process.env.YOUTUBE_PLAYLIST_IDS ?? '').split(',').map((s) => s.trim()).filter((s) => /^PL[\w-]{10,}$/.test(s))
  return fromEnv.length ? fromEnv : DEFAULT_PLAYLISTS
}

async function readFeed(query: string): Promise<Extract<FeedParseResult, { ok: true }> | null> {
  try {
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?${query}`, {
      next: { revalidate: YOUTUBE_REVALIDATE_SECONDS, tags: ['youtube'] },
      signal: AbortSignal.timeout(8000),
      headers: { Accept: 'application/atom+xml, application/xml;q=0.9' },
    })
    if (!res.ok) {
      console.warn(`YouTube feed returned HTTP ${res.status}`)
      return null
    }
    const parsed = parseYouTubeFeed(await res.text())
    if (!parsed.ok) console.warn('YouTube feed response was not a valid Atom feed')
    return parsed.ok ? parsed : null
  } catch (err) {
    console.warn('YouTube feed request failed:', err instanceof Error ? err.message : 'unknown error')
    return null
  }
}

export async function getChannelFeed(): Promise<ChannelFeed> {
  if (!youtubeChannelId) return { status: 'not-configured', videos: [] }
  if (!isChannelId(youtubeChannelId)) {
    console.warn('YOUTUBE_CHANNEL_ID is set but is not a valid channel ID (expected "UC" + 22 characters).')
    return { status: 'invalid-config', videos: [] }
  }
  const channelUrl = `https://www.youtube.com/channel/${youtubeChannelId}`
  const archive = await getChannelArchive(youtubeChannelId)
  if (archive?.length) return { status: 'ok', videos: archive, channelUrl, complete: true }

  const [channel, ...playlists] = await Promise.all([readFeed(`channel_id=${youtubeChannelId}`), ...playlistIds().map((id) => readFeed(`playlist_id=${id}`))])
  if (!channel) return { status: 'unavailable', videos: [], channelUrl }
  const videos = combineFeeds([
    { videos: channel.videos },
    // A playlist feed's own title is the playlist's name.
    ...playlists.flatMap((p) => (p ? [{ videos: p.videos, topic: videoTopic(p.channelTitle ?? '') }] : [])),
  ])
  return { status: 'ok', videos, channelUrl, complete: false }
}
