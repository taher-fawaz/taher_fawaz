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
import { tileLabels, toTileData } from '@/components/content/VideoCard'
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
  const items: BrowserVideo[] = videos.map((v) => ({ ...toTileData(v, locale), topic: v.topic ?? 'tech', rank: rank.get(v.id) ?? 0, labels: tileLabels(v, locale) }))
  const f = d.videos.filters
  const hasViews = videos.some((v) => v.views !== undefined)
  // Only topics that have something in them get a button.
  const tabs = [
    { id: 'all', label: f.all },
    ...(hasViews ? [{ id: 'viral', label: f.viral }] : []),
    ...videoTopics.filter((t) => videos.some((v) => v.topic === t)).map((t) => ({ id: t, label: f[t] })),
  ]

  return (
    <div className="wrap pb-20 md:pb-28">
      <PageHeader title={d.videos.title} lead={d.videos.lead}>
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
