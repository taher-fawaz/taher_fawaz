'use client'

import { useState } from 'react'
import { VideoTile, type VideoTileData, type VideoTileLabels } from './VideoTile'

export type BrowserVideo = VideoTileData & { topic: string; rank: number; labels: VideoTileLabels }
type Tab = { id: string; label: string }
export type BrowserLabels = {
  filter: string
  videos: string
  shorts: string
  more: string
  /** Template with {n} and {total}. */
  shown: string
  empty: string
}

const PAGE = { video: 6, short: 10 } as const

/**
 * The full video library with topic filters, a "most watched" view and "show more" paging.
 * Everything is in the server-rendered list; filtering and paging happen in the browser.
 */
export function VideoBrowser({ videos, tabs, labels, latinDate }: { videos: BrowserVideo[]; tabs: Tab[]; labels: BrowserLabels; latinDate: boolean }) {
  const [tab, setTab] = useState(tabs[0]?.id ?? 'all')
  const viral = tab === 'viral'
  const list = viral ? [...videos].sort((a, b) => a.rank - b.rank) : tab === 'all' ? videos : videos.filter((v) => v.topic === tab)
  const long = list.filter((v) => v.kind === 'video')
  const shorts = list.filter((v) => v.kind === 'short')
  // The "most watched" view is about Shorts first; topic views lead with the full tutorials.
  const groups = viral ? [{ kind: 'short' as const, items: shorts }, { kind: 'video' as const, items: long }] : [{ kind: 'video' as const, items: long }, { kind: 'short' as const, items: shorts }]

  return (
    <div>
      <div role="group" aria-label={labels.filter} className="flex flex-wrap gap-2.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            className="inline-flex min-h-11 items-center rounded-full border-2 border-ink bg-surface px-4.5 font-bold text-ink transition-colors duration-150 hover:bg-yellow aria-pressed:bg-ink aria-pressed:text-yellow"
          >
            {t.label}
          </button>
        ))}
      </div>

      {list.length ? (
        groups.map((g) => (g.items.length ? <Group key={`${tab}-${g.kind}`} kind={g.kind} items={g.items} labels={labels} latinDate={latinDate} ranked={viral} /> : null))
      ) : (
        <p className="mt-12 text-muted">{labels.empty}</p>
      )}
    </div>
  )
}

function Group({ kind, items, labels, latinDate, ranked }: { kind: 'video' | 'short'; items: BrowserVideo[]; labels: BrowserLabels; latinDate: boolean; ranked: boolean }) {
  const [count, setCount] = useState<number>(PAGE[kind])
  const shown = items.slice(0, count)
  const short = kind === 'short'
  return (
    <section className="mt-12" aria-label={short ? labels.shorts : labels.videos}>
      <h2 className="font-display text-[1.5rem] font-bold">
        {short ? labels.shorts : labels.videos} <span className="mono text-[0.9rem] font-normal text-muted">({items.length})</span>
      </h2>
      <ol className={`mt-6 grid gap-x-5 gap-y-10 ${short ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
        {shown.map((v, i) => (
          <li key={v.id} className="relative">
            {ranked ? (
              <span aria-hidden="true" className="mono absolute -top-3 start-2 z-10 grid min-w-8 place-items-center rounded-full border-2 border-ink bg-yellow px-1.5 text-[0.8rem] font-bold text-ink">
                {i + 1}
              </span>
            ) : null}
            <VideoTile video={v} labels={v.labels} latinDate={latinDate} sizes={short ? '(min-width: 1024px) 18vw, (min-width: 640px) 30vw, 50vw' : '(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 100vw'} />
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        {count < items.length ? (
          <button type="button" onClick={() => setCount((c) => c + PAGE[kind])} className="btn btn-ghost">
            {labels.more}
          </button>
        ) : null}
        <p className="text-[0.9rem] text-muted" role="status">{labels.shown.replace('{n}', String(shown.length)).replace('{total}', String(items.length))}</p>
      </div>
    </section>
  )
}
