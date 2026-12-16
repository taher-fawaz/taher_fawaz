import type { FeedVideo } from './youtube-feed-parser'
import type { Video, VideoTopic } from './content/types'

/** Arabic script anywhere in the title marks the video as Arabic; otherwise English. */
export const guessLanguage = (text: string): Video['language'] => (/[؀-ۿ]/.test(text) ? 'ar' : 'en')

/**
 * Subject of a video, from its title only (descriptions mention Flutter on almost everything,
 * even general OOP Shorts). The checks run in order, so "Flutter vs SwiftUI" lands in
 * Flutter. Anything else is general tech/career talk. Playlists can override this.
 */
const TOPIC_RULES: [VideoTopic, RegExp][] = [
  ['unity', /\bunity\b|يونيتي|\bC#/i],
  ['flutter', /flutter|فلاتر|\bdart\b|دارت|دارات|widget/i],
  ['swiftui', /swift|\bios\b|xcode|uikit/i],
]
export function videoTopic(title: string): VideoTopic {
  for (const [topic, re] of TOPIC_RULES) if (re.test(title)) return topic
  return 'tech'
}

/**
 * Combines videos from several feeds (the channel plus its playlists). A video found in more
 * than one keeps the highest view count, and a playlist's topic wins over the title guess,
 * unless the playlist itself is general (then the title decides).
 */
export function combineFeeds(lists: { videos: FeedVideo[]; topic?: VideoTopic }[]): FeedVideo[] {
  const byId = new Map<string, FeedVideo>()
  for (const { videos, topic } of lists) {
    for (const v of videos) {
      const prev = byId.get(v.youtubeId)
      const listTopic = topic && topic !== 'tech' ? topic : undefined
      byId.set(v.youtubeId, {
        ...(prev ?? v),
        views: Math.max(prev?.views ?? -1, v.views ?? -1) >= 0 ? Math.max(prev?.views ?? 0, v.views ?? 0) : undefined,
        topic: prev?.topic ?? listTopic ?? v.topic,
      })
    }
  }
  return [...byId.values()].sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
}

export function feedToVideo(v: FeedVideo): Video {
  return {
    id: `yt-${v.youtubeId}`,
    kind: v.kind,
    youtubeId: v.youtubeId,
    title: v.title,
    language: guessLanguage(v.title),
    description: v.description,
    publishedAt: v.publishedAt,
    featured: false,
    // The feed's hqdefault thumbnail is 480×360.
    thumbnail: v.thumbnailUrl ? { url: v.thumbnailUrl, width: 480, height: 360 } : undefined,
    source: 'youtube',
    views: v.views,
    topic: v.topic ?? videoTopic(v.title),
  }
}

/**
 * YouTube is the source of truth for recent uploads. A Sanity video document with the same
 * YouTube ID only adds editorial choices (featured flag, title/language override, custom
 * thumbnail). Sanity-only videos keep older uploads visible beyond the feed's window.
 * Result is de-duplicated by YouTube ID and sorted newest first.
 */
export function mergeVideos(feed: FeedVideo[], cms: Video[]): Video[] {
  const byId = new Map<string, Video>()
  const playlistTopic = new Map<string, Video['topic']>()
  for (const f of feed) {
    if (f.topic) playlistTopic.set(f.youtubeId, f.topic)
    if (!byId.has(f.youtubeId)) byId.set(f.youtubeId, feedToVideo(f))
  }
  for (const c of cms) {
    if (!c.youtubeId) continue
    const base = byId.get(c.youtubeId)
    byId.set(
      c.youtubeId,
      base
        ? { ...base, id: c.id, title: c.title || base.title, language: c.language || base.language, description: c.description || base.description, featured: c.featured, thumbnail: c.thumbnail ?? base.thumbnail, kind: c.kind, source: 'youtube', topic: playlistTopic.get(c.youtubeId) ?? videoTopic(c.title || base.title) }
        : { ...c, source: 'cms', topic: c.topic ?? videoTopic(c.title) },
    )
  }
  return [...byId.values()].sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
}

/** Most-watched first; videos without a known count go last, newest first among ties. */
export function byViews(videos: Video[]): Video[] {
  return [...videos].sort((a, b) => (b.views ?? -1) - (a.views ?? -1) || (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
}

/**
 * Homepage picks: one regular video (featured first, then the newest) and the two
 * most-watched Shorts, so the strip follows YouTube's numbers on every refresh.
 */
export function pickHomeVideos(videos: Video[], featuredIds: string[]): Video[] {
  const isFeatured = (v: Video) => (featuredIds.length ? featuredIds.includes(v.id) : v.featured)
  const long = videos.filter((v) => v.kind === 'video')
  const main = long.find(isFeatured) ?? long[0]
  const shorts = byViews(videos.filter((v) => v.kind === 'short')).slice(0, 2)
  return [...(main ? [main] : []), ...shorts]
}

/** Course episode number from titles like "13# Jump", "#12 …", "01# Create" or "1 - Output". */
export function episodeNumber(title: string): number | undefined {
  const m = title.match(/^\s*#?\s*(\d{1,3})\s*(?:#|-|–)/)
  return m ? Number(m[1]) : undefined
}
