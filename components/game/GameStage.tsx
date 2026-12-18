'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { CloseIcon, ExternalIcon, PlayIcon } from '@/components/ui/icons'
import { unlock } from '@/lib/achievements'
import { readGameMessage, safePlayUrl } from '@/lib/games'

type Status = 'idle' | 'loading' | 'playing' | 'error'

// iPhone Safari cannot put an iframe in full screen; it gets the new-tab link only.
const noop = () => () => {}
const fullscreenEnabled = () => Boolean(document.fullscreenEnabled)
const serverFalse = () => false

export type GameStageLabels = {
  play: string
  playGame: string
  loading: string
  ready: string
  stage: string
  fullscreen: string
  newTab: string
  exit: string
  retry: string
  error: string
  desktopBest: string
}

/**
 * Click-to-load game player. Nothing from the game is downloaded until the visitor presses
 * Play; then the build loads in a sandboxed iframe from the games origin. Closing the game
 * removes the iframe, which frees the memory the game used.
 */
export function GameStage({ playUrl, title, cover, ratio, mobileReady, labels }: {
  playUrl: string
  title: string
  cover: { url: string; alt: string; lqip?: string }
  /** CSS aspect-ratio, e.g. "16 / 9". */
  ratio: string
  mobileReady: boolean
  labels: GameStageLabels
}) {
  const src = safePlayUrl(playUrl)
  const [status, setStatus] = useState<Status>('idle')
  // Set when the game reports it is playable; its own loading wall shows the progress.
  const [ready, setReady] = useState(false)
  const canFullscreen = useSyncExternalStore(noop, fullscreenEnabled, serverFalse)
  // Bumped on retry so React mounts a fresh iframe.
  const [session, setSession] = useState(0)
  const frame = useRef<HTMLIFrameElement>(null)
  const playButton = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef(false)

  // The game may tell us when it is ready or when it failed. Only its own origin is trusted.
  useEffect(() => {
    if (status === 'idle') return
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return
      const msg = readGameMessage(e.origin, e.data)
      if (msg?.type === 'ready') {
        setStatus('playing')
        setReady(true)
      }
      if (msg?.type === 'error') setStatus('error')
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [status])

  useEffect(() => {
    if (status === 'idle' && returnFocus.current) {
      returnFocus.current = false
      playButton.current?.focus()
    }
  }, [status])

  if (!src) return null

  const start = () => {
    setStatus('loading')
    setReady(false)
    setSession((n) => n + 1)
    unlock('arcade')
  }
  const close = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    returnFocus.current = true
    setStatus('idle')
  }
  const fullscreen = () => {
    frame.current?.requestFullscreen?.().then(() => frame.current?.focus()).catch(() => {})
  }

  // Tall games stay inside the viewport: the width shrinks so the height fits.
  const box = { aspectRatio: ratio, maxWidth: `min(100%, calc(82svh * (${ratio})))` }

  return (
    <div>
      <div className="hw relative mx-auto overflow-hidden rounded-[22px] bg-night" style={box}>
        {status === 'idle' ? (
          <button
            ref={playButton}
            type="button"
            onClick={start}
            aria-label={labels.playGame}
            className="group absolute inset-0 block size-full cursor-pointer"
          >
            <Image src={cover.url} alt={cover.alt} fill priority sizes="(min-width: 1200px) 1150px, 100vw" placeholder={cover.lqip ? 'blur' : 'empty'} blurDataURL={cover.lqip} className="object-cover" />
            <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(23_23_26/0.1),rgb(23_23_26/0.45))] transition-opacity duration-200 group-hover:opacity-70" />
            <span aria-hidden="true" className="absolute inset-0 grid place-items-center p-4">
              {/* Press-start button: an orange disc with the play mark, docked in a white pill. */}
              <span className="flex items-center gap-3.5 rounded-full border-2 border-ink bg-surface py-2 pe-8 ps-2 text-ink shadow-[0_5px_0_var(--ink)] transition-[translate,box-shadow] duration-150 ease-[var(--ease-out)] group-hover:-translate-y-1 group-hover:shadow-[0_8px_0_var(--ink)] group-active:translate-y-1 group-active:shadow-[0_1px_0_var(--ink)] md:gap-4 md:pe-10">
                <span className="grid size-14 place-items-center rounded-full border-2 border-ink bg-orange md:size-[4.5rem]">
                  <PlayIcon size={36} />
                </span>
                <span className="font-display text-[1.45rem] font-bold md:text-[1.9rem]">{labels.play}</span>
              </span>
            </span>
          </button>
        ) : (
          <>
            <iframe
              key={session}
              ref={frame}
              src={src}
              title={`${labels.stage}: ${title}`}
              sandbox="allow-scripts allow-same-origin allow-pointer-lock"
              allow="fullscreen; autoplay; gamepad"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={() => {
                setStatus((s) => (s === 'loading' ? 'playing' : s))
                frame.current?.focus()
              }}
              className="absolute inset-0 size-full border-0 bg-night"
            />
            {status === 'loading' ? (
              <div className="pointer-events-none absolute inset-0 grid place-items-center bg-night text-night-ink">
                <p role="status" className="mono flex items-center gap-3 text-[0.9rem]">
                  <span aria-hidden="true" className="size-2.5 animate-pulse rounded-full bg-yellow motion-reduce:animate-none" />
                  {labels.loading}
                </p>
              </div>
            ) : null}
            <p role="status" className="sr-only">{ready && status === 'playing' ? labels.ready : ''}</p>
            {status === 'error' ? (
              <div className="absolute inset-0 grid place-items-center bg-night p-6 text-center text-night-ink">
                <div>
                  <p role="alert" className="max-w-[40ch]">{labels.error}</p>
                  <button type="button" onClick={start} className="btn mt-5 !min-h-11">{labels.retry}</button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

      {status === 'idle' ? (
        !mobileReady ? <p className="mt-4 hidden text-center text-muted pointer-coarse:block">{labels.desktopBest}</p> : null
      ) : (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          {canFullscreen ? (
            <button type="button" onClick={fullscreen} className="tool-btn gap-2">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
              {labels.fullscreen}
            </button>
          ) : null}
          <a href={src} target="_blank" rel="noopener noreferrer" className="tool-btn gap-2 text-ink no-underline">
            <ExternalIcon size={16} />
            {labels.newTab}
          </a>
          <button type="button" onClick={close} className="tool-btn gap-2">
            <CloseIcon size={16} />
            {labels.exit}
          </button>
        </div>
      )}
    </div>
  )
}
