import type { MetadataRoute } from 'next'
import { localePath, locales } from '@/lib/i18n/config'
import { getArticles, getCategories, getGames, getProjects } from '@/lib/content'
import { siteUrl } from '@/lib/site'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, categories, projects, games] = await Promise.all([getArticles(), getCategories(), getProjects(), getGames()])
  const pair = (path: string) => ({ alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${siteUrl}${localePath(l, path)}`])) } })
  const staticPaths = ['/', '/blog', '/videos', '/games']
  return [
    ...staticPaths.flatMap((p) => locales.map((l) => ({ url: `${siteUrl}${localePath(l, p)}`, ...pair(p) }))),
    ...categories.flatMap((c) => locales.map((l) => ({ url: `${siteUrl}${localePath(l, `/blog/category/${c.slug}`)}` }))),
    // Only projects with a written case study have a page.
    ...projects.filter((p) => p.hasStory).flatMap((p) => locales.map((l) => ({ url: `${siteUrl}${localePath(l, `/projects/${p.slug}`)}`, ...pair(`/projects/${p.slug}`) }))),
    ...games.flatMap((g) => locales.map((l) => ({ url: `${siteUrl}${localePath(l, `/games/${g.slug}`)}`, ...pair(`/games/${g.slug}`) }))),
    // Articles are listed once, under their own language. Samples are excluded.
    ...articles.filter((a) => !a.isSample).map((a) => ({ url: `${siteUrl}${localePath(a.language, `/blog/${a.slug}`)}`, lastModified: a.publishedAt })),
  ]
}
