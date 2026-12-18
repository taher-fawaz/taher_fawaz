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

  return (
    <div className="wrap pb-20 md:pb-28">
      <PageHeader title={d.games.title} lead={d.games.lead} />
      {games.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-7">
          {games.map((g, i) => (
            <li key={g.id}>
              <GameCard
                game={toGameCard(g, locale, i)}
                labels={{ play: d.games.play, early: d.games.early }}
                sizes="(min-width: 1200px) 370px, (min-width: 700px) 50vw, 100vw"
                priority={i < 3}
              />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={d.games.empty}>{d.games.emptyBody}</EmptyState>
      )}
    </div>
  )
}
