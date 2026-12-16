import type { ReactNode } from 'react'
import { ExternalIcon, PlayIcon } from '@/components/ui/icons'
import { YouTubeEmbed } from './YouTubeEmbed'

/** Everything a video card shows, already localized, so server and client lists can share it. */
export type VideoTileData = {
  id: string
  youtubeId?: string
  kind: 'video' | 'short'
  title: string
  language: 'ar' | 'en'
  thumbnailUrl?: string
  date?: { iso: string; text: string }
  /** Compact count ("1.1K") and the full phrase for screen readers ("1.1K views"). */
  score?: { short: string; text: string }
  topic: { label: string; color: string }
  /** Course episode, shown as a level badge. */
  level?: number
  isSample?: boolean
}
export type VideoTileLabels = { kind: string; play: string; openOnYouTube: string; samplePlay: string; sample: string; level: string }

/**
 * A video as a game card: topic-coloured strip on top (same colours as the loadout),
 * the click-to-load player, then title, level and score. Hover lifts it like the other cards.
 */
export function VideoTile({ video, labels, sizes, latinDate, badge, scoreValue, compact }: {
  video: VideoTileData
  labels: VideoTileLabels
  sizes: string
  latinDate?: boolean
  badge?: ReactNode
  /** Raw view count, for the score count-up animation on the home page. */
  scoreValue?: number
  /** Narrow cards (the high-score board) skip the date so the score has room. */
  compact?: boolean
}) {
  const short = video.kind === 'short'
  const watchUrl = video.youtubeId ? (short ? `https://www.youtube.com/shorts/${video.youtubeId}` : `https://www.youtube.com/watch?v=${video.youtubeId}`) : null
  return (
    <article className="hw relative flex h-full flex-col overflow-hidden rounded-[22px] transition-[translate,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[0_8px_0_var(--ink)] motion-reduce:hover:translate-y-0">
      <span aria-hidden="true" className="h-2 shrink-0 border-b-2 border-ink" style={{ background: video.topic.color }} />
      <div className="relative p-2.5 pb-0">
        {badge}
        <div className="overflow-hidden rounded-[14px] border-2 border-ink">
          {video.youtubeId ? (
            <YouTubeEmbed id={video.youtubeId} title={video.title} kind={video.kind} playLabel={labels.play} thumbnailUrl={video.thumbnailUrl} sizes={sizes} />
          ) : (
            // Sample entry: no real video exists yet, so nothing is loaded from YouTube.
            <div role="img" aria-label={labels.samplePlay} className={`relative grid w-full place-items-center bg-night text-night-muted ${short ? 'aspect-[9/16]' : 'aspect-video'}`}>
              <span className="grid size-14 place-items-center rounded-full border-[1.5px] border-gold-lt/70 text-gold-lt/80" aria-hidden="true"><PlayIcon size={22} /></span>
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col px-3.5 pb-3 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="tag inline-flex items-center gap-1.5 whitespace-nowrap !py-1">
            <span aria-hidden="true" className="size-2 rounded-full border border-ink" style={{ background: video.topic.color }} />
            {video.topic.label}
          </span>
          {video.level !== undefined ? <span className="tag !bg-ink !py-1 !text-yellow">{labels.level} {video.level}</span> : null}
          {video.isSample ? <span className="chip chip-mark">{labels.sample}</span> : null}
        </div>
        <p lang={video.language} dir={video.language === 'ar' ? 'rtl' : 'ltr'} className={`mt-2.5 line-clamp-3 text-start font-semibold leading-snug ${short ? 'text-[0.95rem]' : ''} ${video.language === 'ar' ? 'font-ar' : ''}`}>
          {video.title}
        </p>
        <div className="mt-auto flex items-center gap-2 pt-3 text-[0.8rem] text-muted">
          {video.score ? (
            <span className="mono inline-flex items-center gap-1 rounded-full bg-yellow px-2 py-0.5 font-bold text-ink tabular-nums" title={video.score.text}>
              <span aria-hidden="true">★</span>
              <span aria-hidden="true" data-score={scoreValue}>{video.score.short}</span>
              <span className="sr-only">{video.score.text}</span>
            </span>
          ) : null}
          {video.date && !compact ? <time dateTime={video.date.iso} className={`truncate ${latinDate ? 'meta' : ''}`}>{video.date.text}</time> : null}
          {watchUrl ? (
            <a href={watchUrl} target="_blank" rel="noopener noreferrer" aria-label={`${labels.openOnYouTube}: ${video.title}`} title={labels.openOnYouTube} className="-me-2 ms-auto grid size-11 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-yellow">
              <ExternalIcon size={16} />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  )
}
