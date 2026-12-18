import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { isLocale, localePath, locales } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { getGame, getGames } from '@/lib/content'
import { formatDate, pick, tr } from '@/lib/content/localize'
import { aspectRatio, formatSize, safePlayUrl } from '@/lib/games'
import { parseYouTube } from '@/lib/youtube'
import type { GameControl } from '@/lib/content/types'
import type { Locale } from '@/lib/i18n/config'
import { pageMetadata, shareImage, siteUrl } from '@/lib/site'
import { BackIcon, ExternalIcon } from '@/components/ui/icons'
import { GameStage } from '@/components/game/GameStage'
import { YouTubeEmbed } from '@/components/content/YouTubeEmbed'

export async function generateStaticParams() {
  const games = await getGames()
  return locales.flatMap((locale) => games.map((g) => ({ locale, slug: g.slug })))
}

export async function generateMetadata({ params }: PageProps<'/[locale]/games/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isLocale(locale)) return {}
  const game = await getGame(slug)
  if (!game) return {}
  const title = tr(game.title, locale)
  return pageMetadata(locale, `/games/${slug}`, {
    title,
    description: tr(game.summary, locale) || tr(game.tagline, locale),
    image: shareImage(game.cover, tr(game.cover.alt, locale) || title),
  })
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-14">
      <h2 className="font-display text-[1.6rem] font-bold">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  )
}

/** One block of control lines; lines with keys get keycaps, gestures get a plain bullet. */
function Controls({ title, items, locale }: { title: string; items: GameControl[]; locale: Locale }) {
  return (
    <div>
      <h3 className="label">{title}</h3>
      <ul className="mt-3 grid gap-2.5">
        {items.map((c, i) => {
          const action = pick(c.action, locale)
          return (
            <li key={i} className="flex items-start gap-3.5">
              {c.keys.length ? (
                <span className="flex shrink-0 flex-wrap gap-1.5" dir="ltr">
                  {c.keys.map((k) => (
                    <kbd key={k} className="mono grid min-h-8 min-w-8 place-items-center rounded-lg border-2 border-ink bg-surface px-1.5 text-[0.78rem] font-semibold shadow-[0_2px_0_var(--ink)]">{k}</kbd>
                  ))}
                </span>
              ) : (
                <span aria-hidden="true" className="mt-[0.55em] size-2 shrink-0 rounded-full bg-orange" />
              )}
              <span lang={action.lang} className="pt-1">{action.text}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default async function GamePage({ params }: PageProps<'/[locale]/games/[slug]'>) {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  const game = await getGame(slug)
  const playUrl = safePlayUrl(game?.playUrl)
  if (!game || !playUrl) notFound()

  const d = getDictionary(locale)
  const gd = d.games
  const title = pick(game.title, locale)
  const tagline = pick(game.tagline, locale)
  const description = pick(game.description, locale)
  const howTo = game.howToPlay ? pick(game.howToPlay, locale) : null
  const size = formatSize(game.buildSizeMB, locale)
  const trailer = parseYouTube(game.trailer)
  const back = localePath(locale, '/games')

  const facts: [string, ReactNode][] = [
    ...(game.levels ? [[gd.facts.levels, <span key="l" className="mono">{game.levels}</span>] as [string, ReactNode]] : []),
    ...(game.engine ? [[gd.facts.engine, <bdi key="e" dir="ltr">{game.engine}</bdi>] as [string, ReactNode]] : []),
    ...(size ? [[gd.facts.size, size] as [string, ReactNode]] : []),
    ...(game.playTime && tr(game.playTime, locale) ? [[gd.facts.session, tr(game.playTime, locale)] as [string, ReactNode]] : []),
    [gd.facts.devices, game.mobileReady ? gd.facts.mobile : gd.facts.desktop],
    ...(game.releasedAt ? [[gd.facts.released, <span key="r" className={locale === 'en' ? 'meta' : undefined}>{formatDate(game.releasedAt, locale)}</span>] as [string, ReactNode]] : []),
    ...(game.version ? [[gd.facts.version, <bdi key="v" dir="ltr" className="meta">{game.version}</bdi>] as [string, ReactNode]] : []),
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: tr(game.title, 'en') || title.text,
    description: tr(game.summary, 'en') || tr(game.summary, locale),
    url: `${siteUrl}${localePath(locale, `/games/${game.slug}`)}`,
    image: game.cover.url,
    gamePlatform: 'Web browser',
    applicationCategory: 'Game',
    operatingSystem: 'Any',
    ...(game.genres.length ? { genre: game.genres.map((g) => tr(g, 'en')).filter(Boolean) } : {}),
    ...(game.levels ? { numberOfLevels: game.levels } : {}),
    ...(game.version ? { softwareVersion: game.version } : {}),
    ...(game.releasedAt ? { datePublished: game.releasedAt } : {}),
    author: { '@type': 'Person', name: 'Taher Fawaz', url: siteUrl },
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  }

  return (
    <article className="wrap pb-20 md:pb-28">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <header className="pb-8 pt-10 md:pt-14">
        <Link href={back} className="tlink">
          <BackIcon />
          {gd.back}
        </Link>
        <div className="mt-8 flex flex-wrap items-center gap-2">
          {game.genres.map((g, i) => (
            <span key={i} className="chip">{tr(g, locale)}</span>
          ))}
          {game.status === 'early' ? <span className="chip chip-mark">{gd.early}</span> : null}
        </div>
        <div className="mt-4 flex items-center gap-4">
          {game.icon ? <Image src={game.icon.url} alt="" width={72} height={72} className="size-14 shrink-0 sm:size-[4.5rem]" /> : null}
          <h1 lang={title.lang} className="display-2 text-balance">{title.text}</h1>
        </div>
        <p lang={tagline.lang} className="mt-4 max-w-[56ch] text-[1.15rem] text-muted">{tagline.text}</p>
      </header>

      <GameStage
        playUrl={playUrl}
        title={title.text}
        cover={{ url: game.cover.url, alt: tr(game.cover.alt, locale) || title.text, lqip: game.cover.lqip }}
        ratio={aspectRatio(game.aspect)}
        size={size}
        mobileReady={game.mobileReady}
        labels={{
          play: gd.play, playGame: gd.playGame(title.text), loading: gd.loading, ready: gd.ready, stage: gd.stage, fullscreen: gd.fullscreen,
          newTab: gd.newTab, exit: gd.exit, retry: gd.retry, error: gd.error, desktopBest: gd.desktopBest,
        }}
      />

      <div className="mt-6 grid gap-x-14 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <Section title={gd.about}>
            <p lang={description.lang} className="max-w-[62ch] whitespace-pre-line text-[1.1rem] leading-relaxed">{description.text}</p>
          </Section>

          {howTo || game.controls.length || game.touchControls.length ? (
            <Section title={gd.howToPlay}>
              {howTo ? <p lang={howTo.lang} className="mb-8 max-w-[62ch] whitespace-pre-line text-[1.05rem] leading-relaxed">{howTo.text}</p> : null}
              <div className="grid gap-8 md:grid-cols-2">
                {game.controls.length ? <Controls title={gd.onComputer} items={game.controls} locale={locale} /> : null}
                {game.touchControls.length ? <Controls title={gd.onTouch} items={game.touchControls} locale={locale} /> : null}
              </div>
            </Section>
          ) : null}
        </div>

        <aside className="mt-14">
          <dl aria-label={gd.facts.label} className="hw grid gap-4 rounded-[22px] p-5">
            {facts.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 border-b-2 border-dashed border-ink/15 pb-3 last:border-0 last:pb-0">
                <dt className="mono text-[0.75rem] text-muted">{label}</dt>
                <dd className="text-end font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          {game.sourceUrl ? (
            <p className="mt-5">
              <a href={game.sourceUrl} target="_blank" rel="noopener noreferrer" className="tlink">
                {gd.source}
                <ExternalIcon size={16} />
                <span className="sr-only">, {d.game.newTab}</span>
              </a>
            </p>
          ) : null}
        </aside>
      </div>

      {game.screenshots.length ? (
        <Section title={gd.screens}>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-5">
            {game.screenshots.map((s, i) => (
              <li key={`${s.url}-${i}`}>
                <figure>
                  <div className="hw relative overflow-hidden rounded-2xl" style={{ aspectRatio: `${s.width} / ${s.height}` }}>
                    <Image src={s.url} alt={tr(s.alt, locale)} fill sizes="(min-width: 1200px) 370px, (min-width: 700px) 50vw, 100vw" placeholder={s.lqip ? 'blur' : 'empty'} blurDataURL={s.lqip} className="object-cover" />
                  </div>
                  {s.caption && tr(s.caption, locale) ? <figcaption className="mt-2 text-[0.9rem] text-muted">{tr(s.caption, locale)}</figcaption> : null}
                </figure>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {trailer ? (
        <Section title={gd.trailer}>
          <div className={`hw overflow-hidden rounded-[22px] ${trailer.kind === 'short' ? 'max-w-[22rem]' : 'max-w-[56rem]'}`}>
            <YouTubeEmbed id={trailer.id} kind={trailer.kind} title={`${gd.trailer}: ${title.text}`} playLabel={gd.playTrailer(title.text)} sizes="(min-width: 960px) 56rem, 100vw" />
          </div>
        </Section>
      ) : null}

      {game.credits.length ? (
        <Section title={gd.credits}>
          <ul className="grid gap-2.5">
            {game.credits.map((c, i) => {
              const role = c.role ? tr(c.role, locale) : ''
              const name = tr(c.name, locale)
              return (
                <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  {role ? <span className="text-muted">{role}:</span> : null}
                  {c.url ? (
                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4"><bdi>{name}</bdi><span className="sr-only">, {d.game.newTab}</span></a>
                  ) : (
                    <bdi className="font-semibold">{name}</bdi>
                  )}
                  {c.license ? <span className="tag" aria-label={`${gd.license}: ${c.license}`}>{c.license}</span> : null}
                </li>
              )
            })}
          </ul>
        </Section>
      ) : null}

      <p className="mt-16">
        <Link href={back} className="tlink">
          <BackIcon />
          {gd.all}
        </Link>
      </p>
    </article>
  )
}
