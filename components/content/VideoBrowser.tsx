'use client'

import { useRef, useState } from 'react'
import { gsap, MOTION_OK, useGSAP } from '@/components/motion/gsap'
import { VideoTile, type VideoTileData, type VideoTileLabels } from './VideoTile'

export type BrowserVideo = VideoTileData & { topicId: string; rank: number; labels: VideoTileLabels }
type Tab = { id: string; label: string; color?: string; count: number }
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
 * The full video library as a level select: pick a world (topic) or the high-score table,
 * and "Continue" unlocks the next batch. Everything is in the server-rendered list;
 * filtering and paging happen in the browser.
 */
export function VideoBrowser({ videos, tabs, labels, latinDate }: { videos: BrowserVideo[]; tabs: Tab[]; labels: BrowserLabels; latinDate: boolean }) {
  const [tab, setTab] = useState(tabs[0]?.id ?? 'all')
  // Cards only animate in after the visitor does something; the first render is left as-is.
  const [touched, setTouched] = useState(false)
  const viral = tab === 'viral'
  const list = viral ? [...videos].sort((a, b) => a.rank - b.rank) : tab === 'all' ? videos : videos.filter((v) => v.topicId === tab)
  const long = list.filter((v) => v.kind === 'video')
  const shorts = list.filter((v) => v.kind === 'short')
  // High scores are about Shorts first; topic worlds lead with the full courses.
  const groups = viral ? [{ kind: 'short' as const, items: shorts }, { kind: 'video' as const, items: long }] : [{ kind: 'video' as const, items: long }, { kind: 'short' as const, items: shorts }]

  return (
    <div>
      <div role="group" aria-label={labels.filter} className="flex flex-wrap gap-2.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => {
              setTab(t.id)
              setTouched(true)
            }}
            className="group inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-surface px-4 font-bold text-ink shadow-[0_3px_0_var(--ink)] transition-[translate,box-shadow,background-color] duration-150 hover:bg-yellow active:translate-y-[2px] active:shadow-[0_1px_0_var(--ink)] aria-pressed:translate-y-[2px] aria-pressed:bg-ink aria-pressed:text-yellow aria-pressed:shadow-[0_1px_0_var(--ink)]"
          >
            {t.id === 'viral' ? <span aria-hidden="true">🏆</span> : t.color ? <span aria-hidden="true" className="size-3 rounded-full border-2 border-ink group-aria-pressed:border-yellow" style={{ background: t.color }} /> : null}
            <bdi>{t.label}</bdi>
            <span className="mono text-[0.75rem] font-normal opacity-70 tabular-nums">{t.count}</span>
          </button>
        ))}
      </div>

      {list.length ? (
        groups.map((g) =>
          g.items.length ? <Group key={`${tab}-${g.kind}`} kind={g.kind} items={g.items} labels={labels} latinDate={latinDate} ranked={viral} animate={touched} onMore={() => setTouched(true)} /> : null,
        )
      ) : (
        <p className="mt-12 text-muted">{labels.empty}</p>
      )}
    </div>
  )
}

function Group({ kind, items, labels, latinDate, ranked, animate, onMore }: {
  kind: 'video' | 'short'
  items: BrowserVideo[]
  labels: BrowserLabels
  latinDate: boolean
  ranked: boolean
  animate: boolean
  onMore: () => void
}) {
  const [count, setCount] = useState<number>(PAGE[kind])
  const from = useRef(0)
  const scope = useRef<HTMLElement>(null)
  const shown = items.slice(0, count)
  const short = kind === 'short'
  const progress = Math.min(1, shown.length / items.length)

  // New cards (after a filter change or "Continue") pop in one after another.
  useGSAP(
    () => {
      const start = from.current
      from.current = shown.length
      if (!animate) return
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const cards = gsap.utils.toArray<HTMLElement>('[data-card]', scope.current).slice(start)
        if (cards.length) gsap.from(cards, { opacity: 0, y: 24, scale: 0.94, duration: 0.45, stagger: 0.05, ease: 'back.out(1.6)', clearProps: 'transform,opacity' })
      })
      return () => mm.revert()
    },
    { scope, dependencies: [shown.length, animate] },
  )

  return (
    <section ref={scope} className="mt-12" aria-labelledby={`grp-${kind}`}>
      <h2 id={`grp-${kind}`} className="flex items-baseline gap-2.5 font-display text-[1.5rem] font-bold">
        {short ? labels.shorts : labels.videos}
        <span className="mono text-[0.85rem] font-normal text-muted">({items.length})</span>
      </h2>
      <ol className={`mt-6 grid gap-x-4 gap-y-7 ${short ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
        {shown.map((v, i) => (
          <li key={v.id} data-card className="relative">
            <VideoTile
              video={v}
              labels={v.labels}
              latinDate={latinDate}
              sizes={short ? '(min-width: 1024px) 18vw, (min-width: 640px) 30vw, 50vw' : '(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 100vw'}
              badge={
                ranked ? (
                  <span aria-hidden="true" className={`mono absolute start-1 top-1 z-10 grid size-10 -rotate-12 place-items-center rounded-full border-2 border-ink text-[0.85rem] font-bold text-ink shadow-[0_3px_0_var(--ink)] ${i === 0 ? 'bg-yellow' : i < 3 ? 'bg-[#DCDCD6]' : 'bg-surface'}`}>
                    #{i + 1}
                  </span>
                ) : undefined
              }
            />
          </li>
        ))}
      </ol>
      {/* XP bar: how much of this group is unlocked, and "Continue" for the next batch. */}
      <div className="mt-8 flex flex-wrap items-center gap-4">
        {count < items.length ? (
          <button
            type="button"
            onClick={() => {
              onMore()
              setCount((c) => c + PAGE[kind])
            }}
            className="btn"
          >
            <span aria-hidden="true">▶</span> {labels.more}
          </button>
        ) : null}
        <div className="flex min-w-[12rem] flex-1 items-center gap-3 sm:max-w-xs">
          <span aria-hidden="true" className="h-3.5 flex-1 overflow-hidden rounded-full border-2 border-ink bg-surface">
            <span className="block h-full origin-[0_50%] bg-green transition-transform duration-500 ease-out rtl:origin-[100%_50%]" style={{ transform: `scaleX(${progress})` }} />
          </span>
          <p className="mono text-[0.8rem] text-muted tabular-nums" role="status">
            {labels.shown.replace('{n}', String(shown.length)).replace('{total}', String(items.length))}
          </p>
        </div>
      </div>
    </section>
  )
}
