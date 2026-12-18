import { defineArrayMember, defineField, defineType } from 'sanity'
import { arRequired } from './objects'

const LANGS = [{ title: 'Arabic', value: 'ar' }, { title: 'English', value: 'en' }]

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  groups: [{ name: 'profile', title: 'Profile', default: true }, { name: 'contact', title: 'Contact' }, { name: 'home', title: 'Homepage' }],
  fields: [
    defineField({ name: 'name', type: 'localeString', group: 'profile', validation: arRequired('Name') }),
    defineField({ name: 'role', title: 'Professional title', type: 'localeString', group: 'profile' }),
    defineField({ name: 'headline', title: 'Hero headline', type: 'localeString', group: 'home', description: 'Leave empty to use the default headline.' }),
    defineField({ name: 'intro', title: 'Professional description', type: 'localeText', group: 'profile' }),
    defineField({ name: 'story', title: 'About — story', type: 'localeBlockContent', group: 'profile' }),
    defineField({
      name: 'principles', title: 'About — how I work', type: 'array', group: 'profile',
      of: [defineArrayMember({ type: 'object', fields: [defineField({ name: 'title', type: 'localeString' }), defineField({ name: 'text', type: 'localeText' })], preview: { select: { title: 'title.en', subtitle: 'title.ar' } } })],
    }),
    defineField({ name: 'roles', title: 'Engineer / Educator / Builder blurbs', type: 'object', group: 'home', fields: [
      defineField({ name: 'engineer', type: 'localeText' }), defineField({ name: 'educator', type: 'localeText' }), defineField({ name: 'builder', type: 'localeText' }),
    ] }),
    defineField({ name: 'email', title: 'Public email', type: 'string', group: 'contact', validation: (r) => r.email() }),
    defineField({ name: 'location', title: 'City and country only', type: 'localeString', group: 'contact', description: 'Never enter a street address.' }),
    defineField({
      name: 'socials', title: 'Social links', type: 'array', group: 'contact',
      of: [defineArrayMember({ type: 'object', fields: [
        defineField({ name: 'platform', type: 'string', options: { list: ['LinkedIn', 'YouTube', 'TikTok', 'Instagram', 'Facebook', 'GitHub', 'X', 'Medium'] }, validation: (r) => r.required() }),
        defineField({ name: 'url', type: 'url', validation: (r) => r.required().uri({ scheme: ['https'] }) }),
      ], preview: { select: { title: 'platform', subtitle: 'url' } } })],
    }),
    defineField({ name: 'featuredProjects', type: 'array', group: 'home', of: [defineArrayMember({ type: 'reference', to: [{ type: 'project' }] })], validation: (r) => r.max(2) }),
    defineField({ name: 'featuredArticles', type: 'array', group: 'home', of: [defineArrayMember({ type: 'reference', to: [{ type: 'article' }] })], validation: (r) => r.max(3) }),
    defineField({ name: 'featuredVideos', title: 'Featured videos (1 video + 2 Shorts)', type: 'array', group: 'home', of: [defineArrayMember({ type: 'reference', to: [{ type: 'video' }] })], validation: (r) => r.max(3) }),
  ],
  preview: { prepare: () => ({ title: 'Site settings' }) },
})

export const experience = defineType({
  name: 'experience',
  title: 'Experience',
  type: 'document',
  orderings: [{ title: 'Start date, newest', name: 'startDesc', by: [{ field: 'startDate', direction: 'desc' }] }],
  fields: [
    defineField({ name: 'employer', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'role', type: 'localeString', validation: arRequired('Role') }),
    defineField({ name: 'location', type: 'localeString' }),
    defineField({ name: 'workMode', type: 'string', options: { list: [{ title: 'On-site', value: 'onsite' }, { title: 'Hybrid', value: 'hybrid' }, { title: 'Remote', value: 'remote' }], layout: 'radio', direction: 'horizontal' } }),
    defineField({ name: 'startDate', type: 'date', options: { dateFormat: 'MMM YYYY' }, validation: (r) => r.required() }),
    defineField({ name: 'endDate', type: 'date', description: 'Leave empty for the current role.', options: { dateFormat: 'MMM YYYY' },
      validation: (r) => r.custom((end, ctx) => {
        const start = (ctx.document as { startDate?: string } | undefined)?.startDate
        return !end || !start || end >= start ? true : 'End date must be after the start date'
      }) }),
    defineField({ name: 'summary', type: 'localeText' }),
    defineField({ name: 'highlights', type: 'array', of: [defineArrayMember({ type: 'localeText' })] }),
    defineField({ name: 'technologies', type: 'array', of: [defineArrayMember({ type: 'string' })], options: { layout: 'tags' } }),
    defineField({ name: 'visible', title: 'Show on the website', type: 'boolean', initialValue: true }),
    defineField({ name: 'needsReview', title: 'Dates still need confirmation', type: 'boolean', initialValue: false, description: 'Shows a small “dates under review” marker publicly.' }),
  ],
  preview: { select: { title: 'employer', subtitle: 'role.en', start: 'startDate' }, prepare: ({ title, subtitle, start }) => ({ title, subtitle: [subtitle, start].filter(Boolean).join(' · ') }) },
})

export const project = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  orderings: [{ title: 'Manual order', name: 'orderAsc', by: [{ field: 'order', direction: 'asc' }] }],
  groups: [{ name: 'main', title: 'Main', default: true }, { name: 'media', title: 'Media' }, { name: 'story', title: 'Case study' }],
  fields: [
    defineField({ name: 'title', type: 'string', group: 'main', validation: (r) => r.required() }),
    defineField({ name: 'slug', type: 'slug', group: 'main', options: { source: 'title' }, validation: (r) => r.required() }),
    defineField({ name: 'summary', type: 'localeText', group: 'main', validation: arRequired('Summary') }),
    defineField({ name: 'domain', title: 'Domain · country', type: 'localeString', group: 'main' }),
    defineField({ name: 'role', type: 'localeString', group: 'main' }),
    defineField({ name: 'period', type: 'string', group: 'main', description: 'e.g. “Jul 2025 – Now”' }),
    defineField({ name: 'technologies', type: 'array', group: 'main', of: [defineArrayMember({ type: 'string' })], options: { layout: 'tags' } }),
    defineField({ name: 'contributions', type: 'array', group: 'main', of: [defineArrayMember({ type: 'localeText' })], description: 'Only real, verifiable contributions.' }),
    defineField({ name: 'links', type: 'array', group: 'main', of: [defineArrayMember({ type: 'object', fields: [defineField({ name: 'label', type: 'string' }), defineField({ name: 'url', type: 'url' })] })] }),
    defineField({ name: 'featured', type: 'boolean', group: 'main', initialValue: false }),
    defineField({ name: 'order', type: 'number', group: 'main', initialValue: 100 }),
    defineField({ name: 'cover', title: 'Cover image', type: 'figure', group: 'media', description: 'Use only approved, genuine screenshots or logos.' }),
    defineField({ name: 'gallery', type: 'array', group: 'media', of: [defineArrayMember({ type: 'figure' })] }),
    defineField({ name: 'caseStudy', title: 'Case study (optional)', type: 'localeBlockContent', group: 'story' }),
  ],
  preview: { select: { title: 'title', subtitle: 'domain.en', media: 'cover' } },
})

export const category = defineType({
  name: 'category',
  title: 'Category',
  type: 'document',
  fields: [
    defineField({ name: 'title', type: 'localeString', validation: arRequired('Title') }),
    defineField({ name: 'slug', type: 'slug', options: { source: 'title.en' }, validation: (r) => r.required() }),
    defineField({ name: 'description', type: 'localeText' }),
    defineField({ name: 'order', type: 'number', initialValue: 10 }),
  ],
  preview: { select: { title: 'title.en', subtitle: 'title.ar' } },
})

/** A multi-part article series. Parts are `article` documents that reference this document. */
export const series = defineType({
  name: 'series',
  title: 'Article series',
  type: 'document',
  description: 'Publish the series before publishing any of its parts. The public site shows only published parts.',
  fields: [
    defineField({ name: 'title', type: 'localeString', validation: arRequired('Title') }),
    defineField({ name: 'slug', type: 'slug', description: 'Latin characters, e.g. “flutter-architecture”.', options: { source: 'title.en' }, validation: (r) => r.required() }),
    defineField({ name: 'description', title: 'Short introduction', type: 'localeText', description: 'One or two sentences on what the series covers.' }),
    defineField({ name: 'totalParts', title: 'Planned number of parts', type: 'number', validation: (r) => r.required().integer().min(2).max(8) }),
  ],
  preview: { select: { title: 'title.ar', subtitle: 'title.en' } },
})

export const article = defineType({
  name: 'article',
  title: 'Article',
  type: 'document',
  orderings: [{ title: 'Published, newest', name: 'publishedDesc', by: [{ field: 'publishedAt', direction: 'desc' }] }],
  fields: [
    defineField({ name: 'language', type: 'string', initialValue: 'ar', options: { list: LANGS, layout: 'radio', direction: 'horizontal' }, validation: (r) => r.required() }),
    defineField({ name: 'title', type: 'string', validation: (r) => r.required().max(120) }),
    defineField({ name: 'slug', type: 'slug', description: 'Use Latin characters, e.g. “bloc-or-riverpod”.', options: { source: 'title' }, validation: (r) => r.required() }),
    defineField({ name: 'excerpt', type: 'text', rows: 3, validation: (r) => r.max(240) }),
    defineField({ name: 'cover', type: 'figure', validation: (r) => r.custom((v) => (v ? true : 'Add a cover image before review')).warning() }),
    defineField({ name: 'category', type: 'reference', to: [{ type: 'category' }] }),
    defineField({ name: 'series', title: 'Series (optional)', type: 'reference', to: [{ type: 'series' }], description: 'Leave empty for a standalone article.' }),
    defineField({
      name: 'seriesPart', title: 'Part number', type: 'number', description: 'Position inside the series, starting at 1.',
      hidden: ({ document }) => !document?.series,
      validation: (r) => r.integer().min(1).max(8).custom((v, ctx) => (ctx.document?.series && !v ? 'Part number is required for a series article' : true)),
    }),
    defineField({ name: 'publishedAt', title: 'Publish date', type: 'datetime', description: 'Articles without a date (or with a future date) are not shown on the site.' }),
    defineField({ name: 'body', type: 'blockContent' }),
    defineField({
      name: 'translationOf', title: 'Translation of', type: 'reference', to: [{ type: 'article' }],
      description: 'For an English version, select the original Arabic article. Leave empty on originals.',
      options: { filter: ({ document }) => ({ filter: '_id != $id && !defined(translationOf)', params: { id: document._id.replace(/^drafts\./, '') } }) },
    }),
    defineField({ name: 'seo', type: 'seo' }),
  ],
  preview: { select: { title: 'title', lang: 'language', date: 'publishedAt', media: 'cover' }, prepare: ({ title, lang, date, media }) => ({ title, media, subtitle: `${String(lang).toUpperCase()} · ${date ? String(date).slice(0, 10) : 'not scheduled'}` }) },
})

export const video = defineType({
  name: 'video',
  title: 'Video',
  type: 'document',
  orderings: [{ title: 'Published, newest', name: 'publishedDesc', by: [{ field: 'publishedAt', direction: 'desc' }] }],
  fields: [
    defineField({
      name: 'url', title: 'YouTube URL', type: 'url', description: 'Watch, youtu.be or /shorts/ URL. Shorts are detected automatically.',
      validation: (r) => r.required().custom((v) => (!v || /(youtube\.com\/(watch\?v=|shorts\/|embed\/)|youtu\.be\/)[\w-]{11}/.test(String(v)) ? true : 'Enter a valid YouTube video or Shorts URL')),
    }),
    defineField({ name: 'title', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'language', type: 'string', initialValue: 'ar', options: { list: LANGS, layout: 'radio', direction: 'horizontal' } }),
    defineField({ name: 'description', type: 'text', rows: 3 }),
    defineField({ name: 'category', type: 'reference', to: [{ type: 'category' }] }),
    defineField({ name: 'thumbnail', title: 'Custom thumbnail (optional)', type: 'figure', description: 'If empty, the YouTube thumbnail is used.' }),
    defineField({ name: 'publishedAt', type: 'datetime' }),
    defineField({ name: 'featured', type: 'boolean', initialValue: false }),
  ],
  preview: { select: { title: 'title', subtitle: 'url' } },
})

/** Origin that serves the game builds. Keep in sync with GAMES_ORIGIN in lib/games.ts. */
const GAMES_ORIGIN = 'https://games.taherfawaz.com'

/** One control line: optional keys (shown as keycaps) and what they do. */
export const gameControl = defineType({
  name: 'gameControl',
  title: 'Control',
  type: 'object',
  fields: [
    defineField({ name: 'keys', type: 'array', of: [defineArrayMember({ type: 'string' })], options: { layout: 'tags' }, description: 'e.g. Space, R, Esc. Leave empty for mouse or touch gestures.' }),
    defineField({ name: 'action', type: 'localeString', validation: arRequired('Action') }),
  ],
  preview: { select: { keys: 'keys', title: 'action.en', ar: 'action.ar' }, prepare: ({ keys, title, ar }) => ({ title: title || ar, subtitle: (keys ?? []).join(' / ') }) },
})

/** A browser game served from games.taherfawaz.com and played in a click-to-load iframe. */
export const game = defineType({
  name: 'game',
  title: 'Game',
  type: 'document',
  orderings: [{ title: 'Manual order', name: 'orderAsc', by: [{ field: 'order', direction: 'asc' }] }],
  groups: [{ name: 'main', title: 'Main', default: true }, { name: 'play', title: 'Build' }, { name: 'media', title: 'Media' }, { name: 'credits', title: 'Credits' }],
  fields: [
    defineField({ name: 'title', type: 'localeString', group: 'main', validation: arRequired('Title') }),
    defineField({ name: 'slug', type: 'slug', group: 'main', description: 'Latin characters. Must match the build folder on games.taherfawaz.com.', options: { source: 'title.en' }, validation: (r) => r.required() }),
    defineField({ name: 'tagline', title: 'Tagline (one line)', type: 'localeString', group: 'main', validation: arRequired('Tagline') }),
    defineField({ name: 'summary', title: 'Short description', type: 'localeText', group: 'main', description: 'One or two sentences for search results and link previews.', validation: arRequired('Short description') }),
    defineField({ name: 'description', type: 'localeText', group: 'main', validation: arRequired('Description') }),
    defineField({ name: 'howToPlay', title: 'How to play (optional)', type: 'localeText', group: 'main' }),
    defineField({
      name: 'controls', title: 'Controls: keyboard and mouse', type: 'array', group: 'main', description: 'Keys are optional: a line like “Drag the lantern with the mouse” needs none.',
      of: [defineArrayMember({ type: 'gameControl' })],
    }),
    defineField({
      name: 'touchControls', title: 'Controls: touch', type: 'array', group: 'main', description: 'Shown to visitors on phones and tablets.',
      of: [defineArrayMember({ type: 'gameControl' })],
    }),
    defineField({ name: 'genres', type: 'array', group: 'main', of: [defineArrayMember({ type: 'localeString' })], validation: (r) => r.max(4) }),
    defineField({ name: 'featured', type: 'boolean', group: 'main', initialValue: false, description: 'Featured games show first on the home page.' }),
    defineField({ name: 'order', type: 'number', group: 'main', initialValue: 100 }),
    defineField({
      name: 'playUrl', title: 'Play URL', type: 'url', group: 'play',
      description: `${GAMES_ORIGIN}/<slug>/`,
      validation: (r) => r.required().custom((v) => (!v || new RegExp(`^${GAMES_ORIGIN.replace(/\./g, '\\.')}/[a-z0-9-]+/(index\\.html)?$`).test(String(v)) ? true : `Use ${GAMES_ORIGIN}/<slug>/`)),
    }),
    defineField({ name: 'buildSizeMB', title: 'Download size (MB)', type: 'number', group: 'play', description: 'Compressed size of the build, shown on the Play button.', validation: (r) => r.required().positive().max(200) }),
    defineField({ name: 'aspect', title: 'Aspect ratio', type: 'string', group: 'play', initialValue: '16:9', options: { list: ['16:9', '4:3', '1:1', '9:16'], layout: 'radio', direction: 'horizontal' }, validation: (r) => r.required() }),
    defineField({ name: 'mobileReady', title: 'Playable on phones', type: 'boolean', group: 'play', initialValue: false, description: 'Off shows a “best on a computer” note on phones.' }),
    defineField({ name: 'engine', type: 'string', group: 'play', initialValue: 'Unity' }),
    defineField({ name: 'version', type: 'string', group: 'play' }),
    defineField({ name: 'levels', type: 'number', group: 'play', validation: (r) => r.integer().min(1) }),
    defineField({ name: 'releasedAt', title: 'Release date', type: 'date', group: 'play' }),
    defineField({ name: 'playTime', title: 'Typical session', type: 'localeString', group: 'play', description: 'e.g. “5 min”' }),
    defineField({ name: 'status', type: 'string', group: 'play', initialValue: 'released', options: { list: [{ title: 'Released', value: 'released' }, { title: 'Early build', value: 'early' }], layout: 'radio', direction: 'horizontal' } }),
    defineField({ name: 'cover', title: 'Cover (16:9, 1600×900)', type: 'figure', group: 'media', validation: (r) => r.required() }),
    defineField({ name: 'icon', title: 'Icon (square, transparent PNG)', type: 'image', group: 'media' }),
    defineField({ name: 'screenshots', type: 'array', group: 'media', of: [defineArrayMember({ type: 'figure' })], validation: (r) => r.max(8) }),
    defineField({
      name: 'trailer', title: 'Trailer (YouTube URL, optional)', type: 'url', group: 'media',
      validation: (r) => r.custom((v) => (!v || /(youtube\.com\/(watch\?v=|shorts\/|embed\/)|youtu\.be\/)[\w-]{11}/.test(String(v)) ? true : 'Enter a YouTube URL')),
    }),
    defineField({ name: 'sourceUrl', title: 'Source code URL (optional)', type: 'url', group: 'media' }),
    defineField({
      name: 'credits', type: 'array', group: 'credits', description: 'Every third-party asset (art, music, fonts, sounds) with its licence.',
      of: [defineArrayMember({
        type: 'object', name: 'credit',
        fields: [
          defineField({ name: 'name', type: 'localeString', description: 'Person, font or asset. English is used when Arabic is empty.', validation: (r) => r.custom((v) => ((v as { ar?: string; en?: string } | undefined)?.en?.trim() || (v as { ar?: string } | undefined)?.ar?.trim() ? true : 'Name is required')) }),
          defineField({ name: 'role', type: 'localeString', description: 'e.g. “Font”, “Design, code, art and sound”' }),
          defineField({ name: 'license', title: 'Licence', type: 'string', description: 'e.g. CC0, CC BY 4.0' }),
          defineField({ name: 'url', type: 'url' }),
        ],
        preview: { select: { title: 'name.en', ar: 'name.ar', subtitle: 'license' }, prepare: ({ title, ar, subtitle }) => ({ title: title || ar, subtitle }) },
      })],
    }),
  ],
  preview: { select: { title: 'title.en', ar: 'title.ar', subtitle: 'slug.current', media: 'cover' }, prepare: ({ title, ar, subtitle, media }) => ({ title: title || ar, subtitle, media }) },
})
