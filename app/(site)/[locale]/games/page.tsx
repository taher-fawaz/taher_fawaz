import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { isLocale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { getGames } from '@/lib/content'
import { pageMetadata } from '@/lib/site'
import { EmptyState, PageHeader } from '@/components/ui/primitives'
import { GameCard, toGameCard } from '@/components/game/GameCard'

export async function generateMetadata({ params }: PageProps<'/[locale]/games'>): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const d = getDictionary(locale)
  return pageMetadata(locale, '/games', { title: d.games.title, description: d.games.lead })
}

export default async function GamesPage({ params }: PageProps<'/[locale]/games'>) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const d = getDictionary(locale)
  const games = await getGames()
  // An odd count leads with one wide card; the rest (or an even count) sit in pairs.
  const wide = games.length % 2 ? games[0] : undefined
  const pairs = wide ? games.slice(1) : games
  const labels = { play: d.games.play, early: d.games.early, levels: d.games.facts.levels, session: d.games.facts.session }

  return (
    <div className="wrap pb-20 md:pb-28">
      <PageHeader title={d.games.title} lead={d.games.lead} />
      {games.length ? (
        <>
          {wide ? <GameCard featured game={toGameCard(wide, locale)} labels={labels} sizes="(min-width: 1200px) 720px, (min-width: 768px) 62vw, 100vw" priority /> : null}
          {pairs.length ? (
            <ul className={`${wide ? 'mt-8' : ''} grid gap-7 md:grid-cols-2`}>
              {pairs.map((g, i) => (
                <li key={g.id}>
                  <GameCard game={toGameCard(g, locale)} labels={labels} sizes="(min-width: 1200px) 560px, (min-width: 768px) 50vw, 100vw" priority={!wide && i < 2} />
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : (
        <EmptyState title={d.games.empty}>{d.games.emptyBody}</EmptyState>
      )}
    </div>
  )
}
