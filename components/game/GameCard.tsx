import Image from 'next/image'
import Link from 'next/link'
import { localePath, type Locale } from '@/lib/i18n/config'
import { pick, tr } from '@/lib/content/localize'
import { PlayIcon } from '@/components/ui/icons'
import { isolate } from '@/components/ui/Isolate'
import type { Game } from '@/lib/content/types'

export function toGameCard(game: Game, locale: Locale): GameCardData {
  const title = pick(game.title, locale)
  return {
    href: localePath(locale, `/games/${game.slug}`),
    title,
    tagline: pick(game.tagline, locale),
    cover: { url: game.cover.url, alt: tr(game.cover.alt, locale) || title.text, lqip: game.cover.lqip },
    icon: game.icon?.url ?? null,
    genres: game.genres.map((g) => tr(g, locale)).filter(Boolean),
    levels: game.levels ?? null,
    playTime: game.playTime ? tr(game.playTime, locale) || null : null,
    early: game.status === 'early',
  }
}

/** Everything a game card shows, already localized. */
export type GameCardData = {
  href: string
  title: { text: string; lang: 'ar' | 'en' }
  tagline: { text: string; lang: 'ar' | 'en' }
  cover: { url: string; alt: string; lqip?: string }
  icon: string | null
  genres: string[]
  levels: number | null
  playTime: string | null
  early: boolean
}

export type GameCardLabels = { play: string; early: string; levels: string; session: string }

/** The round orange "press start" disc that sits on a cover. */
function PlayDisc({ big }: { big?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid place-items-center rounded-full border-2 border-ink bg-orange text-ink shadow-[0_4px_0_var(--ink)] transition-[translate,scale,box-shadow] duration-150 ease-[var(--ease-out)] group-hover:-translate-y-1 group-hover:shadow-[0_7px_0_var(--ink)] group-active:translate-y-0.5 group-active:shadow-[0_1px_0_var(--ink)] ${big ? 'size-20 md:size-24' : 'size-16'}`}
    >
      <PlayIcon size={big ? 40 : 30} />
    </span>
  )
}

/** The game's icon on a dark tile, like a cartridge sticker. */
function IconTile({ src, className = '' }: { src: string; className?: string }) {
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-2xl border-2 border-ink bg-night shadow-[0_3px_0_var(--ink)] ${className}`}>
      <Image src={src} alt="" width={96} height={96} className="size-[78%] object-contain" />
    </span>
  )
}

function Cover({ game, sizes, priority, big }: { game: GameCardData; sizes: string; priority?: boolean; big?: boolean }) {
  return (
    <>
      <Image
        src={game.cover.url}
        alt={game.cover.alt}
        fill
        sizes={sizes}
        priority={priority}
        placeholder={game.cover.lqip ? 'blur' : 'empty'}
        blurDataURL={game.cover.lqip}
        className="object-cover transition-[scale] duration-500 ease-[var(--ease-out)] group-hover:scale-[1.04] motion-reduce:transition-none"
      />
      {/* A soft vignette keeps the disc and the chips readable on any cover. */}
      <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgb(23_23_26/0.35))]" />
      <span className="absolute inset-0 grid place-items-center">
        <PlayDisc big={big} />
      </span>
    </>
  )
}

/**
 * A game as a cartridge. The whole card is one link to the game's page.
 * `featured` lays it out wide (cover beside the details) for the first game in a list.
 */
export function GameCard({ game, labels, sizes, priority, featured }: {
  game: GameCardData
  labels: GameCardLabels
  sizes: string
  priority?: boolean
  featured?: boolean
}) {
  const facts = [
    game.levels ? { label: labels.levels, value: String(game.levels) } : null,
    game.playTime ? { label: labels.session, value: game.playTime } : null,
  ].filter((f): f is { label: string; value: string } => f !== null)

  const chips = (
    <span className="flex flex-wrap gap-1.5">
      {game.genres.slice(0, 3).map((g) => (
        <span key={g} className="chip !bg-device">{g}</span>
      ))}
      {game.early ? <span className="chip chip-mark">{labels.early}</span> : null}
    </span>
  )

  if (featured) {
    return (
      <Link
        href={game.href}
        className="hw group grid overflow-hidden rounded-[30px] text-ink no-underline transition-[translate,box-shadow] duration-150 hover:-translate-y-1 hover:shadow-[0_8px_0_var(--ink)] md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
      >
        <span className="relative block aspect-video overflow-hidden border-b-2 border-ink bg-night md:aspect-auto md:min-h-[22rem] md:border-b-0 md:border-e-2">
          <Cover game={game} sizes={sizes} priority={priority} big />
        </span>
        <span className="flex flex-col gap-5 bg-device p-6 md:p-8">
          <span className="flex items-center gap-4">
            {game.icon ? <IconTile src={game.icon} className="size-16" /> : null}
            {chips}
          </span>
          <span>
            <span lang={game.title.lang} className="hover-underline block font-display text-[clamp(1.7rem,3vw,2.3rem)] font-bold leading-tight">{game.title.text}</span>
            <span lang={game.tagline.lang} className="mt-2 block text-[1.1rem] text-muted">{game.tagline.text}</span>
          </span>
          {facts.length ? (
            <span className="grid grid-cols-2 gap-3">
              {facts.map((f) => (
                <span key={f.label} className="rounded-2xl border-2 border-ink bg-surface px-4 py-3">
                  <span className="label block">{f.label}</span>
                  <span className="mt-1 block whitespace-nowrap font-display text-[1.15rem] font-bold">{isolate(f.value)}</span>
                </span>
              ))}
            </span>
          ) : null}
          <span className="btn pointer-events-none mt-auto self-start !min-h-13 !px-7 !text-[1.1rem] group-hover:-translate-y-0.5 group-hover:shadow-[0_6px_0_var(--ink)]">
            <PlayIcon size={20} /> {labels.play}
          </span>
        </span>
      </Link>
    )
  }

  return (
    <Link
      href={game.href}
      className="hw group flex h-full flex-col overflow-hidden rounded-[26px] text-ink no-underline transition-[translate,box-shadow] duration-150 hover:-translate-y-1 hover:shadow-[0_8px_0_var(--ink)] active:translate-y-0.5 active:shadow-[0_2px_0_var(--ink)]"
    >
      <span className="relative block aspect-video overflow-hidden border-b-2 border-ink bg-night">
        <Cover game={game} sizes={sizes} priority={priority} />
      </span>
      <span className="relative flex flex-1 flex-col bg-device p-5 pt-6">
        {game.icon ? <IconTile src={game.icon} className="absolute -top-8 end-5 size-14" /> : null}
        {chips}
        <span lang={game.title.lang} className="hover-underline mt-4 font-display text-[1.35rem] font-bold leading-snug">{game.title.text}</span>
        <span lang={game.tagline.lang} className="mt-1.5 text-muted">{game.tagline.text}</span>
        <span className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-orange px-4 py-1.5 font-semibold shadow-[0_3px_0_var(--ink)]">
            <PlayIcon size={16} /> {labels.play}
          </span>
          {game.playTime ? <span className="text-[0.9rem] text-muted">{isolate(game.playTime)}</span> : null}
        </span>
      </span>
    </Link>
  )
}
