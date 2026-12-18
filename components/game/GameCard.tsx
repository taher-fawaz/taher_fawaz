import Image from 'next/image'
import Link from 'next/link'
import { localePath, type Locale } from '@/lib/i18n/config'
import { pick, tr } from '@/lib/content/localize'
import { formatSize } from '@/lib/games'
import type { Game } from '@/lib/content/types'

const STRIPS = ['#FFD98A', '#9FE0C4', '#7FA6FF', '#FF8A5C', '#D9C7FF']

export function toGameCard(game: Game, locale: Locale, index: number): GameCardData {
  const title = pick(game.title, locale)
  return {
    href: localePath(locale, `/games/${game.slug}`),
    title,
    tagline: pick(game.tagline, locale),
    cover: { url: game.cover.url, alt: tr(game.cover.alt, locale) || title.text, lqip: game.cover.lqip },
    genres: game.genres.map((g) => tr(g, locale)).filter(Boolean),
    size: formatSize(game.buildSizeMB, locale),
    early: game.status === 'early',
    color: STRIPS[index % STRIPS.length]!,
  }
}

/** Everything a game card shows, already localized. */
export type GameCardData = {
  href: string
  title: { text: string; lang: 'ar' | 'en' }
  tagline: { text: string; lang: 'ar' | 'en' }
  cover: { url: string; alt: string; lqip?: string }
  genres: string[]
  size: string | null
  early: boolean
  color: string
}

/**
 * A game as a cartridge: a coloured label strip with the genre, the cover as the "screen",
 * then title, tagline and the play prompt. The whole card is one link to the game's page.
 */
export function GameCard({ game, labels, sizes, priority }: {
  game: GameCardData
  labels: { play: string; early: string }
  sizes: string
  priority?: boolean
}) {
  return (
    <Link
      href={game.href}
      className="hw group flex h-full flex-col overflow-hidden rounded-[26px] text-ink no-underline transition-[translate,box-shadow] duration-150 hover:-translate-y-1 hover:shadow-[0_8px_0_var(--ink)] active:translate-y-0.5 active:shadow-[0_2px_0_var(--ink)]"
    >
      <span className="flex items-center justify-between gap-3 border-b-2 border-ink px-4 py-2.5" style={{ background: game.color }}>
        <span className="label truncate !text-ink">{game.genres.slice(0, 2).join(' · ') || 'Unity'}</span>
        {game.early ? <span className="chip !py-1 !text-[0.7rem]">{labels.early}</span> : null}
      </span>
      <span className="relative block aspect-video overflow-hidden border-b-2 border-ink bg-night">
        <Image
          src={game.cover.url}
          alt={game.cover.alt}
          fill
          sizes={sizes}
          priority={priority}
          placeholder={game.cover.lqip ? 'blur' : 'empty'}
          blurDataURL={game.cover.lqip}
          className="object-cover transition-[scale] duration-300 group-hover:scale-[1.03]"
        />
      </span>
      <span className="flex flex-1 flex-col p-5">
        <span lang={game.title.lang} className="hover-underline font-display text-[1.35rem] font-bold leading-snug">{game.title.text}</span>
        <span lang={game.tagline.lang} className="mt-2 text-muted">{game.tagline.text}</span>
        <span className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-orange px-4 py-1.5 font-semibold">
            <span aria-hidden="true" className="text-[0.8em]">▶</span> {labels.play}
          </span>
          {game.size ? <span className="mono text-[0.8rem] text-muted">{game.size}</span> : null}
        </span>
      </span>
    </Link>
  )
}
