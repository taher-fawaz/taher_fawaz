import type { Video } from '@/lib/content/types'
import type { Locale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { formatDate, formatViews } from '@/lib/content/localize'
import { VideoTile, type VideoTileData, type VideoTileLabels } from './VideoTile'

/** Plain, localized data for one video (safe to pass to client components). */
export function toTileData(video: Video, locale: Locale): VideoTileData {
  return {
    id: video.id,
    youtubeId: video.youtubeId,
    kind: video.kind,
    title: video.title,
    language: video.language,
    thumbnailUrl: video.thumbnail?.url,
    date: video.publishedAt ? { iso: video.publishedAt, text: formatDate(video.publishedAt, locale) } : undefined,
    // A brand-new upload at 0 views says nothing useful, so the count shows from 1 up.
    views: video.views ? formatViews(video.views, locale) : undefined,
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
  }
}

export function VideoCard({ video, locale, sizes }: { video: Video; locale: Locale; sizes: string }) {
  return <VideoTile video={toTileData(video, locale)} labels={tileLabels(video, locale)} sizes={sizes} latinDate={locale === 'en'} />
}
