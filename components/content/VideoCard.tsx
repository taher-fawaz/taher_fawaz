import type { Video, VideoTopic } from '@/lib/content/types'
import type { Locale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { formatDate, formatViews } from '@/lib/content/localize'
import { episodeNumber } from '@/lib/video-library'
import { VideoTile, type VideoTileData, type VideoTileLabels } from './VideoTile'

/** Topic colours match the loadout cards: Flutter blue, SwiftUI orange, Unity green. */
export const TOPIC_COLORS: Record<VideoTopic, string> = { flutter: '#7FA6FF', swiftui: '#FF8A5C', unity: '#9FE0C4', tech: '#FFD98A' }

export const compactNumber = (n: number, locale: Locale) =>
  new Intl.NumberFormat(locale === 'ar' ? 'ar-u-nu-latn' : 'en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)

/** Plain, localized data for one video (safe to pass to client components). */
export function toTileData(video: Video, locale: Locale): VideoTileData {
  const topic = video.topic ?? 'tech'
  return {
    id: video.id,
    youtubeId: video.youtubeId,
    kind: video.kind,
    title: video.title,
    language: video.language,
    thumbnailUrl: video.thumbnail?.url,
    date: video.publishedAt ? { iso: video.publishedAt, text: formatDate(video.publishedAt, locale) } : undefined,
    // A brand-new upload at 0 views says nothing useful, so the score shows from 1 up.
    score: video.views ? { short: compactNumber(video.views, locale), text: formatViews(video.views, locale) } : undefined,
    topic: { label: getDictionary(locale).videos.filters[topic], color: TOPIC_COLORS[topic] },
    level: episodeNumber(video.title),
    isSample: video.isSample,
  }
}

export function tileLabels(video: Pick<Video, 'kind' | 'title'>, locale: Locale): VideoTileLabels {
  const d = getDictionary(locale)
  return {
    kind: video.kind === 'short' ? d.videos.youtubeShort : d.videos.youtubeVideo,
    play: d.videos.play(video.title),
    openOnYouTube: d.videos.openOnYouTube,
    samplePlay: d.videos.samplePlay,
    sample: d.common.sample,
    level: d.game.level,
  }
}

export function VideoCard({ video, locale, sizes }: { video: Video; locale: Locale; sizes: string }) {
  return <VideoTile video={toTileData(video, locale)} labels={tileLabels(video, locale)} sizes={sizes} latinDate={locale === 'en'} />
}
