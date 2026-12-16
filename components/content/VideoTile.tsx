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
  views?: string
  isSample?: boolean
}
export type VideoTileLabels = { kind: string; play: string; openOnYouTube: string; samplePlay: string; sample: string }

export function VideoTile({ video, labels, sizes, latinDate }: { video: VideoTileData; labels: VideoTileLabels; sizes: string; latinDate?: boolean }) {
  const short = video.kind === 'short'
  const watchUrl = video.youtubeId ? (short ? `https://www.youtube.com/shorts/${video.youtubeId}` : `https://www.youtube.com/watch?v=${video.youtubeId}`) : null
  return (
    <figure data-reveal className="min-w-0">
      {video.youtubeId ? (
        <YouTubeEmbed id={video.youtubeId} title={video.title} kind={video.kind} playLabel={labels.play} thumbnailUrl={video.thumbnailUrl} sizes={sizes} />
      ) : (
        // Sample entry: no real video exists yet, so nothing is loaded from YouTube.
        <div role="img" aria-label={labels.samplePlay} className={`relative grid w-full place-items-center bg-night text-night-muted ${short ? 'aspect-[9/16]' : 'aspect-video'}`}>
          <span className="grid size-14 place-items-center rounded-full border-[1.5px] border-gold-lt/70 text-gold-lt/80" aria-hidden="true"><PlayIcon size={22} /></span>
          <span className="absolute inset-x-0 bottom-0 flex justify-between gap-2 px-3.5 py-3 text-[0.75rem]">
            <span>{labels.kind}</span>
            <span>{labels.sample}</span>
          </span>
        </div>
      )}
      <figcaption className="mt-3">
        <p lang={video.language} dir={video.language === 'ar' ? 'rtl' : 'ltr'} className={`text-start font-medium leading-snug ${video.language === 'ar' ? 'font-ar' : ''}`}>{video.title}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.85rem] text-muted">
          <span>{labels.kind}</span>
          {video.date ? <time dateTime={video.date.iso} className={latinDate ? 'meta' : ''}>{video.date.text}</time> : null}
          {video.views ? <span className="tabular-nums">{video.views}</span> : null}
          {video.isSample ? <span className="chip chip-mark">{labels.sample}</span> : null}
          {watchUrl ? (
            <a href={watchUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-6 items-center gap-1 underline underline-offset-4 hover:text-ink">
              {labels.openOnYouTube}
              <ExternalIcon size={14} />
            </a>
          ) : null}
        </p>
      </figcaption>
    </figure>
  )
}
