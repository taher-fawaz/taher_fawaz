import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { isLocale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { getVideoLibrary } from '@/lib/content'
import { videoTopics } from '@/lib/content/types'
import { byViews } from '@/lib/video-library'
import { pageMetadata } from '@/lib/site'
import { EmptyState, PageHeader } from '@/components/ui/primitives'
import { ExternalIcon } from '@/components/ui/icons'
import { compactNumber, tileLabels, toTileData, TOPIC_COLORS } from '@/components/content/VideoCard'
import { VideoBrowser, type BrowserVideo } from '@/components/content/VideoBrowser'

export async function generateMetadata({ params }: PageProps<'/[locale]/videos'>): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const d = getDictionary(locale)
  return pageMetadata(locale, '/videos', { title: d.videos.title, description: d.videos.lead })
}

export default async function VideosPage({ params }: PageProps<'/[locale]/videos'>) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const d = getDictionary(locale)
  const { videos, feedStatus, channelUrl, complete } = await getVideoLibrary()

  // Rank once on the server; the browser only filters and pages.
  const rank = new Map(byViews(videos).map((v, i) => [v.id, i]))
  const items: BrowserVideo[] = videos.map((v) => ({ ...toTileData(v, locale), topicId: v.topic ?? 'tech', rank: rank.get(v.id) ?? 0, labels: tileLabels(v, locale) }))
  const f = d.videos.filters
  const hasViews = videos.some((v) => v.views !== undefined)
  // Only topics that have something in them get a button.
  const tabs = [
    { id: 'all', label: f.all, count: videos.length },
    ...(hasViews ? [{ id: 'viral', label: f.viral, count: videos.filter((v) => v.views).length }] : []),
    ...videoTopics
      .map((t) => ({ id: t, label: f[t], color: TOPIC_COLORS[t], count: videos.filter((v) => v.topic === t).length }))
      .filter((t) => t.count > 0),
  ]
  // The HUD: what's in the library, from YouTube's own numbers.
  const totalViews = videos.reduce((sum, v) => sum + (v.views ?? 0), 0)
  const hud = [
    { label: d.videos.hud.videos, value: String(videos.filter((v) => v.kind === 'video').length) },
    { label: d.videos.hud.shorts, value: String(videos.filter((v) => v.kind === 'short').length) },
    ...(totalViews ? [{ label: d.videos.hud.views, value: compactNumber(totalViews, locale) }] : []),
  ]

  return (
    <div className="wrap pb-20 md:pb-28">
      <PageHeader title={d.game.vidTitle} lead={d.videos.lead}>
        <dl className="mt-7 flex flex-wrap gap-3">
          {hud.map((h) => (
            <div key={h.label} className="hw flex items-baseline gap-2.5 rounded-2xl px-4 py-2.5">
              <dt className="text-[0.85rem] text-muted">{h.label}</dt>
              <dd className="mono text-[1.25rem] font-bold tabular-nums">{h.value}</dd>
            </div>
          ))}
        </dl>
        {channelUrl ? (
          <p className="mt-5 text-muted">
            {!complete ? `${d.videos.recentNote} ` : null}
            <a href={channelUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-ink">
              {d.videos.channel}
              <ExternalIcon size={14} />
            </a>
          </p>
        ) : null}
      </PageHeader>
      {feedStatus === 'unavailable' ? <p role="status" className="mb-8 text-muted">{d.videos.unavailable}</p> : null}
      {items.length ? (
        <VideoBrowser
          videos={items}
          tabs={tabs}
          latinDate={locale === 'en'}
          labels={{ filter: d.videos.filter, videos: d.videos.videos, shorts: d.videos.shorts, more: d.videos.more, shown: d.videos.shown, empty: d.videos.emptyFilter }}
        />
      ) : (
        <EmptyState title={d.empty.videos}>{d.empty.videosBody}</EmptyState>
      )}
    </div>
  )
}
