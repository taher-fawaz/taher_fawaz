'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import { ArrowIcon, BackIcon } from '@/components/ui/icons'
import { isolate } from '@/components/ui/Isolate'

export type Shot = { url: string; alt: string; width: number; height: number; lqip?: string }

/**
 * Screenshots as a carousel: one large slide (swipe on touch, scroll-snap does the work),
 * previous/next buttons, a counter, and a row of thumbnails underneath. Each slide's text
 * is its visible caption, so the image itself is decorative to screen readers.
 */
export function ScreenshotGallery({ shots, labels }: {
  shots: Shot[]
  /** `shots[i]` names slide i, e.g. "Screenshot 2 of 6". */
  labels: { region: string; prev: string; next: string; shots: string[] }
}) {
  const track = useRef<HTMLUListElement>(null)
  const thumbs = useRef<HTMLUListElement>(null)
  const [index, setIndex] = useState(0)
  const total = shots.length
  const ratio = `${shots[0]!.width} / ${shots[0]!.height}`

  const go = (i: number) => {
    const n = (i + total) % total
    const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    const slide = track.current?.children[n] as HTMLElement | undefined
    const t = track.current
    // Scroll the track only (scrollIntoView would also move the page).
    if (slide && t) t.scrollTo({ left: slide.offsetLeft - t.offsetLeft - (t.clientLeft || 0), behavior })
    ;(thumbs.current?.children[n] as HTMLElement | undefined)?.scrollIntoView({ behavior, block: 'nearest', inline: 'nearest' })
    setIndex(n)
  }

  // Follow swipes and keyboard scrolling. scrollLeft is negative in RTL, hence Math.abs.
  const onScroll = () => {
    const t = track.current
    if (!t || !t.clientWidth) return
    const n = Math.min(total - 1, Math.round(Math.abs(t.scrollLeft) / t.clientWidth))
    if (n !== index) setIndex(n)
  }

  return (
    <div>
      <div className="hw relative overflow-clip rounded-[22px] bg-night">
        <ul
          ref={track}
          onScroll={onScroll}
          tabIndex={0}
          aria-label={labels.region}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {shots.map((s, i) => (
            <li key={`${s.url}-${i}`} className="w-full shrink-0 snap-start" aria-hidden={i !== index}>
              <figure>
                <div className="relative" style={{ aspectRatio: ratio }}>
                  <Image src={s.url} alt="" fill sizes="(min-width: 1200px) 1150px, 100vw" placeholder={s.lqip ? 'blur' : 'empty'} blurDataURL={s.lqip} className="object-cover" />
                </div>
                <figcaption className="border-t-2 border-ink bg-surface px-5 py-3.5 text-[0.98rem]">
                  <span className="sr-only">{labels.shots[i]}: </span>
                  {isolate(s.alt)}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>

        {total > 1 ? (
          <>
            <span className="mono pointer-events-none absolute end-3 top-3 rounded-full border-2 border-ink bg-surface px-3 py-1 text-[0.78rem] font-semibold" dir="ltr" aria-hidden="true">
              {index + 1} / {total}
            </span>
            {/* Vertically centred on the image, not on image + caption. */}
            <div className="pointer-events-none absolute inset-x-3 top-0 flex items-center justify-between" style={{ aspectRatio: ratio }}>
              <button type="button" onClick={() => go(index - 1)} aria-label={labels.prev} className="tool-btn pointer-events-auto !size-12 !p-0 shadow-[0_3px_0_var(--ink)]">
                <BackIcon size={20} strokeWidth={2} />
              </button>
              <button type="button" onClick={() => go(index + 1)} aria-label={labels.next} className="tool-btn pointer-events-auto !size-12 !p-0 shadow-[0_3px_0_var(--ink)]">
                <ArrowIcon size={20} strokeWidth={2} />
              </button>
            </div>
          </>
        ) : null}
      </div>

      {total > 1 ? (
        <ul ref={thumbs} className="mt-5 flex gap-3 overflow-x-auto px-0.5 pb-2 pt-1">
          {shots.map((s, i) => (
            <li key={`${s.url}-${i}`} className="shrink-0">
              <button
                type="button"
                onClick={() => go(i)}
                aria-label={labels.shots[i]}
                aria-current={i === index ? 'true' : undefined}
                className={`relative block w-28 overflow-hidden rounded-xl border-2 border-ink transition-[translate,box-shadow,opacity] duration-150 md:w-36 ${i === index ? '-translate-y-0.5 opacity-100 shadow-[0_4px_0_var(--orange)]' : 'opacity-60 hover:opacity-100'}`}
                style={{ aspectRatio: ratio }}
              >
                <Image src={s.url} alt="" fill sizes="144px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
