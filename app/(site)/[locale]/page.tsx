import Link from 'next/link'
import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { isLocale, localePath, type Locale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { getCareer, getGames, getHomeData, getProjects } from '@/lib/content'
import { assignLandmarks } from '@/lib/landmarks'
import { tr } from '@/lib/content/localize'
import { pageMetadata, siteUrl } from '@/lib/site'
import { Handheld } from '@/components/game/Handheld'
import { ProjectCards, type CardData } from '@/components/game/ProjectCards'
import { JourneyMap, type Stop } from '@/components/game/JourneyMap'
import { Loadout, type LoadoutSkill } from '@/components/game/Loadout'
import { tileLabels, toTileData } from '@/components/content/VideoCard'
import { VideoStage } from '@/components/content/VideoStage'
import { GameCard, toGameCard } from '@/components/game/GameCard'
import { ContactForm } from '@/components/contact/ContactForm'
import { Ltr } from '@/components/ui/primitives'
import { SocialLinks } from '@/components/site/SocialLinks'
import { DeferredSections } from '@/components/motion/DeferredSections'

// Card and cartridge colours cycle through the palette's light tints.
const TINTS = ['#FF8A5C', '#7FA6FF', '#9FE0C4', '#FFD98A', '#D9C7FF', '#C9D2CF']

export async function generateMetadata({ params }: PageProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params
  return isLocale(locale) ? pageMetadata(locale, '/') : {}
}

const enter = (i: number) => ({ 'data-hero-item': '', style: { '--i': i } as CSSProperties })

function SectionTitle({ id, label, title, hint }: { id: string; label: string; title: string; hint?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="label">{label}</p>
        <h2 id={id} className="section-title mt-2.5">{title}</h2>
      </div>
      {hint ? <p className="max-w-[36ch] text-muted">{hint}</p> : null}
    </div>
  )
}

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()
  const locale: Locale = raw
  const d = getDictionary(locale)
  const g = d.game
  const [{ settings, articles, videos }, projects, experience, games] = await Promise.all([getHomeData(locale), getProjects(), getCareer(), getGames()])
  const current = experience.find((e) => !e.end)
  const mainVideo = videos.find((v) => v.kind === 'video')
  const topShorts = videos.filter((v) => v.kind === 'short')

  const cards: CardData[] = projects.map((p, i) => ({
    id: p.id,
    no: `#${String(i + 1).padStart(3, '0')}`,
    rarity: p.featured ? g.legendary : g.rare,
    legendary: p.featured,
    color: TINTS[i % TINTS.length]!,
    title: p.title,
    domain: tr(p.domain, locale),
    role: tr(p.role, locale),
    period: p.period,
    summary: [tr(p.summary, locale), p.contributions[0] ? tr(p.contributions[0], locale) : ''].filter(Boolean).join(' '),
    stack: p.technologies.slice(0, 5),
    cover: p.cover ? { url: p.cover.url, alt: tr(p.cover.alt, locale) } : undefined,
    links: p.links.filter((l) => l.label && l.url),
    story: p.hasStory ? localePath(locale, `/projects/${p.slug}`) : undefined,
  }))

  // Oldest first, so the path reads as a journey toward today; each stop gets its own city landmark.
  const journey = [...experience].reverse()
  const landmarks = assignLandmarks(journey.map((e) => tr(e.location, 'en')))
  // The journey starts at graduation (engineering, 2018), before the first job.
  const gradStop: Stop = {
    id: 'graduation', company: g.grad.company, short: g.grad.short, role: g.grad.role, years: '2018', place: '', note: g.grad.note,
    now: false, review: false, tint: '#E8E2F7', landmark: 'gradCap', landmarkName: g.landmarks.gradCap,
  }
  const jobStops: Stop[] = journey.map((e, i) => ({
    id: e.id,
    company: e.employer,
    short: e.employer.replace(/\s*\(.*\)$/, '').replace(/\s+(Co\.|CO-living)$/i, ''),
    role: tr(e.role, locale),
    years: `${e.start.slice(0, 4)} – ${e.end ? e.end.slice(0, 4) : d.common.present}`,
    place: tr(e.location, locale),
    note: e.highlights[0] ? tr(e.highlights[0], locale) : tr(e.summary, locale),
    now: !e.end,
    review: e.needsReview,
    tint: TINTS[i % TINTS.length]!,
    landmark: landmarks[i]!,
    landmarkName: g.landmarks[landmarks[i]!],
  }))
  const stops = jobStops.length ? [gradStop, ...jobStops] : []

  // Sections are numbered in the order they render, so a hidden one never leaves a gap.
  const shown = [cards.length && 'work', stops.length && 'experience', 'articles', 'videos', 'skills', games.length && 'arcade', 'contact'].filter(Boolean) as string[]
  const num = (id: string, name: string) => `${String(shown.indexOf(id) + 1).padStart(2, '0')} · ${name}`
  const arcade = games.slice(0, 3)
  // An odd count leads with one wide card; the rest (or an even count) sit in pairs.
  const arcadeWide = arcade.length % 2 ? arcade[0] : undefined
  const arcadePairs = arcadeWide ? arcade.slice(1) : arcade
  const cardLabels = { play: d.games.play, early: d.games.early, levels: d.games.facts.levels, session: d.games.facts.session }

  const skills = [...new Set([...projects.flatMap((p) => p.technologies), ...experience.flatMap((e) => e.technologies)])].slice(0, 12)
  const f = d.contact.form
  // Taher's own ranking: Flutter is the main skill, then SwiftUI, then Unity (chips follow his Unity 2D course).
  const loadout: LoadoutSkill[] = [
    { id: 'flutter', name: 'Flutter', monogram: 'Fl', level: 3, color: '#7FA6FF', ...g.tiers.flutter, chips: ['Dart', 'Bloc · Cubit', 'Provider · GetX', 'Clean Architecture', 'MVVM', 'REST · DIO', 'Firebase', 'Method Channel'] },
    { id: 'swiftui', name: 'SwiftUI', monogram: 'Sw', level: 2, color: '#FF8A5C', ...g.tiers.swiftui, chips: ['Swift', 'UIKit', 'MVVM', 'Clean Architecture', 'Combine', 'async/await', 'Alamofire', 'Kingfisher'] },
    { id: 'unity', name: 'Unity', monogram: 'Un', level: 1, color: '#9FE0C4', ...g.tiers.unity, chips: ['C#', 'Unity 2D', 'Sprites', 'Input System', 'Rigidbody 2D', 'Collider 2D', 'Physics 2D'] },
  ]

  const personJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Taher Fawaz',
    jobTitle: tr(settings.role, 'en'),
    url: `${siteUrl}${localePath(locale)}`,
    knowsAbout: skills,
    sameAs: settings.socials.map((s) => s.url).filter(Boolean),
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, '\\u003c') }} />

      {/* Hero + handheld */}
      <section id="top" aria-labelledby="hero-title" className="wrap flex flex-wrap items-center gap-12 overflow-x-clip pb-24 pt-16 md:pt-20">
        <div className="min-w-0 flex-[999_1_30rem]">
          <p {...enter(0)} className="chip !gap-2.5 !px-3.5 !py-1.5 !text-[0.8rem]">
            <span aria-hidden="true" className="size-2.5 rounded-full bg-green" />
            {tr(settings.role, locale)}
          </p>
          <h1 id="hero-title" {...enter(1)} className="display-1 mt-6">
            {g.heroA} <mark className="rounded-xl bg-yellow px-[0.12em] text-ink">{g.heroHl}</mark>
            {g.heroB} <span className="text-orange-ink">{g.heroEnd}</span>
          </h1>
          <p {...enter(2)} className="mt-6 max-w-[54ch] text-[1.15rem] text-[#4A4945]">{g.intro}</p>
          <div {...enter(3)} className="mt-9 flex flex-wrap gap-3.5">
            <Link href="#work" className="btn">{g.seeWork} <span aria-hidden="true" className="icon-fwd">→</span></Link>
            <Link href="#play" className="btn btn-ghost"><span aria-hidden="true">▶</span> {g.play}</Link>
          </div>
          {current ? (
            <p {...enter(4)} className="mt-8 text-[0.95rem] text-muted">
              {g.nowPlaying}: <strong className="text-ink">{tr(current.role, locale)} · <Ltr>{current.employer}</Ltr></strong>
            </p>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-[1_1_22rem] justify-center">
          <Handheld
            labels={g.device}
            items={[
              { label: g.menu.work, target: 'work' },
              { label: g.menu.experience, target: 'experience' },
              { label: g.menu.articles, target: 'articles' },
              { label: g.menu.videos, target: 'videos' },
              { label: g.menu.play, target: 'play' },
              ...(games.length ? [{ label: g.menu.arcade, target: 'arcade' }] : []),
              { label: g.menu.contact, target: 'contact' },
            ]}
          />
        </div>
      </section>

      {/* Skills strip */}
      {skills.length ? (
        <div className="marquee-wrap overflow-hidden border-y-2 border-ink bg-ink text-paper" aria-label={g.skills}>
          <ul className="marquee flex w-max gap-10 py-4 font-[family-name:var(--font-unbounded)] text-[1.15rem] font-semibold" dir="ltr">
            {[...skills, ...skills].map((s, i) => (
              <li key={i} aria-hidden={i >= skills.length} className="flex items-center gap-10 whitespace-nowrap">
                {s}
                <span aria-hidden="true" style={{ color: ['#FF5B1F', '#FFC93C', '#7FA6FF'][i % 3] }}>✦</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Work */}
      {cards.length ? (
        <section id="work" aria-labelledby="work-title" className="defer-render wrap pb-6 pt-20 md:pb-10 md:pt-28">
          <SectionTitle id="work-title" label={num('work', g.workLabel)} title={g.workTitle} hint={g.workHint} />
          <div className="mt-12">
            <ProjectCards cards={cards} labels={{ screenshot: g.screenshot, flip: g.flip, back: g.back, openOn: g.openOn, newTab: g.newTab, readStory: d.projects.readStory }} />
          </div>
        </section>
      ) : null}

      {/* Experience */}
      {stops.length ? (
        <section id="experience" aria-labelledby="exp-title" className="defer-render wrap pb-6 pt-20 md:pb-10 md:pt-28">
          <SectionTitle id="exp-title" label={num('experience', g.expLabel)} title={g.expTitle} hint={g.expHint} />
          <div className="mt-14">
            <JourneyMap stops={stops} labels={{ stops: g.expList, stage: g.stage, of: g.of, cleared: g.cleared, current: g.current, here: g.here, review: d.common.underReview }} />
          </div>
        </section>
      ) : null}

      {/* Articles */}
      <section id="articles" aria-labelledby="art-title" className="defer-render wrap pb-6 pt-20 md:pb-10 md:pt-28">
        <SectionTitle id="art-title" label={num('articles', g.artLabel)} title={g.artTitle} hint={g.artHint} />
        <ul className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(18rem,1fr))] gap-6">
          {articles.map((a, i) => (
            <li key={a.id}>
              <Link href={localePath(locale, `/blog/${a.slug}`)} className="hw group block h-full rounded-[26px] p-6 no-underline transition-transform duration-150 hover:-translate-y-0.5">
                <span className="flex justify-between gap-3">
                  <span className="label">{a.category ? tr(a.category.title, locale) : d.nav.blog}</span>
                  {i === 0 ? <span className="chip !bg-green !text-ink">{g.newBadge}</span> : null}
                </span>
                <span lang={a.language} dir={a.language === 'ar' ? 'rtl' : 'ltr'} className="hover-underline mt-4 block text-start font-[family-name:var(--font-alexandria)] text-[1.45rem] font-bold leading-relaxed">
                  {a.title}
                </span>
                <span className="mono mt-4 block text-[0.8rem] text-orange-ink">{g.read} <span aria-hidden="true" className="icon-fwd inline-block">→</span></span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-8">
          <Link href={localePath(locale, '/blog')} className="tlink">{d.common.allArticles} <span aria-hidden="true" className="icon-fwd inline-block">→</span></Link>
        </p>
      </section>

      {/* Videos: the latest tutorial and the two most-watched Shorts */}
      <section id="videos" aria-labelledby="vid-title" className="defer-render wrap pb-6 pt-20 md:pb-10 md:pt-28">
        <SectionTitle id="vid-title" label={num('videos', g.vidLabel)} title={g.vidTitle} />
        {videos.length ? (
          <>
            <div className="mt-12">
              <VideoStage
                main={mainVideo ? { video: toTileData(mainVideo, locale), labels: tileLabels(mainVideo, locale) } : undefined}
                top={topShorts.map((v) => ({ video: toTileData(v, locale), labels: tileLabels(v, locale), views: v.views }))}
                labels={{ nowPlaying: g.onScreen, highScores: g.highScores, ranks: [...g.ranks] }}
                numberLocale={locale === 'ar' ? 'ar-u-nu-latn' : 'en'}
                latinDate={locale === 'en'}
              />
            </div>
            <p className="mt-8">
              <Link href={localePath(locale, '/videos')} className="tlink">{d.common.allVideos} <span aria-hidden="true" className="icon-fwd inline-block">→</span></Link>
            </p>
          </>
        ) : (
          <div className="mt-12 rounded-[26px] border-2 border-dashed border-ink p-6">
            <p className="font-display text-[1.45rem] font-bold">{g.videosSoon}</p>
            <p className="mt-1.5 text-muted">{g.videosBody}</p>
          </div>
        )}
      </section>

      {/* Skills */}
      <section id="skills" aria-labelledby="skills-title" className="defer-render wrap pb-6 pt-20 md:pb-10 md:pt-28">
        <SectionTitle id="skills-title" label={num('skills', g.skillsLabel)} title={g.skillsTitle} hint={g.skillsHint} />
        <div className="mt-12">
          <Loadout skills={loadout} equipped={g.equipped} />
        </div>
      </section>

      {/* Arcade: up to three games, one wide card when the count is odd, then pairs */}
      {arcade.length ? (
        <section id="arcade" aria-labelledby="arcade-title" className="defer-render wrap pb-6 pt-20 md:pb-10 md:pt-28">
          <SectionTitle id="arcade-title" label={num('arcade', g.arcLabel)} title={g.arcTitle} />
          {arcadeWide ? (
            <div className="mt-12">
              <GameCard featured game={toGameCard(arcadeWide, locale)} labels={cardLabels} sizes="(min-width: 1200px) 720px, (min-width: 768px) 62vw, 100vw" />
            </div>
          ) : null}
          {arcadePairs.length ? (
            <ul className={`${arcadeWide ? 'mt-8' : 'mt-12'} grid gap-7 md:grid-cols-2`}>
              {arcadePairs.map((game) => (
                <li key={game.id}>
                  <GameCard game={toGameCard(game, locale)} labels={cardLabels} sizes="(min-width: 1200px) 560px, (min-width: 768px) 50vw, 100vw" />
                </li>
              ))}
            </ul>
          ) : null}
          {games.length > arcade.length ? (
            <p className="mt-8">
              <Link href={localePath(locale, '/games')} className="tlink">{d.games.all} <span aria-hidden="true" className="icon-fwd inline-block">→</span></Link>
            </p>
          ) : null}
        </section>
      ) : null}

      {/* Contact */}
      <section id="contact" aria-labelledby="contact-title" className="defer-render wrap pb-20 pt-20 md:pt-28">
        <div className="flex flex-wrap gap-10 rounded-[40px] border-2 border-ink bg-orange p-[clamp(1.75rem,5vw,4rem)] shadow-[0_10px_0_var(--ink)]">
          <div className="min-w-0 flex-[1_1_20rem]">
            <p className="mono text-[0.82rem]">{num('contact', g.contactLabel)}</p>
            <h2 id="contact-title" className="section-title mt-2.5">{g.contactTitle}</h2>
            <p className="mt-4 max-w-[34ch] text-[1.1rem]">{g.contactBody}</p>
            {settings.email ? (
              <p className="mt-6"><a href={`mailto:${settings.email}`} className="font-semibold underline underline-offset-4"><Ltr>{settings.email}</Ltr></a></p>
            ) : null}
            <p className="mt-6 text-[0.92rem]">{d.contact.location}: {tr(settings.location, locale)}</p>
            {settings.socials.some((s) => s.url) ? (
              <>
                <p className="mb-3 mt-8 font-semibold">{d.socials.follow}</p>
                <SocialLinks socials={settings.socials} variant="cards" labels={{ ...d.socials, newTab: d.game.newTab }} />
              </>
            ) : null}
          </div>
          <div className="min-w-0 flex-[999_1_26rem]">
            <ContactForm
              locale={locale}
              copy={{
                name: f.name, email: f.email, topic: f.topic, message: f.message, choose: f.choose, send: f.send, sending: f.sending, privacy: f.privacy,
                topics: f.topics,
                errors: f.errors,
                status: { invalid: f.fixErrors, sent: f.success, failed: f.failed, 'not-configured': f.notConfigured, rejected: f.spam },
              }}
            />
          </div>
        </div>
      </section>

      <DeferredSections />
    </>
  )
}
