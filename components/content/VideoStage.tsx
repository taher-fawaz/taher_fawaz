'use client'

import { useRef } from 'react'
import { gsap, MOTION_OK, useGSAP } from '@/components/motion/gsap'
import { VideoTile, type VideoTileData, type VideoTileLabels } from './VideoTile'

type Item = { video: VideoTileData; labels: VideoTileLabels; views?: number }

/**
 * Home video section: the latest tutorial on the big "now playing" screen and the
 * most-watched Shorts on a high-score board. When it scrolls into view the screen powers
 * on, the Shorts drop in like cartridges, the medals stamp and the scores count up.
 * Nothing is hidden before JS runs or under reduced motion; only transform/opacity animate.
 */
export function VideoStage({ main, top, labels, numberLocale, latinDate }: {
  main?: Item
  top: Item[]
  labels: { nowPlaying: string; highScores: string; ranks: string[] }
  numberLocale: string
  latinDate: boolean
}) {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        // Already on screen when the page loads: leave it exactly as rendered.
        if (root.getBoundingClientRect().top < window.innerHeight * 0.85) return
        const q = gsap.utils.selector(root)
        const fmt = new Intl.NumberFormat(numberLocale, { notation: 'compact', maximumFractionDigits: 1 })
        const tl = gsap.timeline({ paused: true })
        tl.from(q('[data-stage-screen]'), { opacity: 0, y: 48, rotate: -1.5, duration: 0.7, ease: 'back.out(1.4)' })
          .from(q('[data-stage-board]'), { opacity: 0, x: 24, duration: 0.5 }, 0.15)
          .from(q('[data-stage-slot]'), { opacity: 0, y: -40, duration: 0.55, stagger: 0.14, ease: 'back.out(1.7)' }, 0.3)
          .from(q('[data-stage-medal]'), { scale: 0.2, rotate: -45, opacity: 0, duration: 0.45, stagger: 0.14, ease: 'back.out(2.2)' }, 0.65)
        for (const el of q<HTMLElement>('[data-score]')) {
          const end = Number(el.dataset.score)
          if (!Number.isFinite(end) || end <= 0) continue
          const counter = { v: 0 }
          tl.to(counter, { v: end, duration: 1, ease: 'power2.out', onUpdate: () => { el.textContent = fmt.format(Math.round(counter.v)) } }, 0.75)
        }
        // IntersectionObserver rather than ScrollTrigger: it stays right while the sections above
        // are still skipped by content-visibility and only have an estimated height.
        const io = new IntersectionObserver(
          (entries) => {
            if (!entries.some((e) => e.isIntersecting)) return
            io.disconnect()
            tl.play()
          },
          { rootMargin: '0px 0px -25% 0px' },
        )
        io.observe(root)
        return () => {
          io.disconnect()
          tl.progress(1).kill()
        }
      })
      return () => mm.revert()
    },
    { scope },
  )

  return (
    <div ref={scope} className="grid items-start gap-6 md:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      {main ? (
        <div data-stage-screen className="relative pt-3">
          <span className="chip absolute start-5 top-0 z-10 !gap-2 !bg-ink !text-yellow">
            <span aria-hidden="true" className="size-2 rounded-full bg-orange" />
            {labels.nowPlaying}
          </span>
          <VideoTile video={main.video} labels={main.labels} latinDate={latinDate} sizes="(min-width: 768px) 58vw, 100vw" />
        </div>
      ) : null}
      {top.length ? (
        <section data-stage-board aria-label={labels.highScores} className="relative rounded-[28px] border-2 border-dashed border-ink p-3 pt-6 md:mt-3">
          <span className="chip absolute start-5 top-0 z-10 -translate-y-1/2 !gap-2 !bg-yellow">
            <span aria-hidden="true">🏆</span>
            {labels.highScores}
          </span>
          <ol className="grid grid-cols-2 gap-3">
            {top.map((t, i) => (
              <li key={t.video.id} data-stage-slot className="relative">
                <VideoTile
                  video={t.video}
                  labels={t.labels}
                  latinDate={latinDate}
                  scoreValue={t.views}
                  compact
                  sizes="(min-width: 768px) 18vw, 50vw"
                  badge={
                    <span data-stage-medal className={`mono absolute start-1 top-1 z-10 grid size-11 -rotate-12 place-items-center rounded-full border-2 border-ink text-[0.95rem] font-bold text-ink shadow-[0_3px_0_var(--ink)] ${i === 0 ? 'bg-yellow' : 'bg-[#DCDCD6]'}`}>
                      <span aria-hidden="true">#{i + 1}</span>
                      <span className="sr-only">{labels.ranks[i] ?? `#${i + 1}`}</span>
                    </span>
                  }
                />
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  )
}
