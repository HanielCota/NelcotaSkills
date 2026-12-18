import { expect, test } from 'bun:test'

import { skillPath } from '#contract'

import {
  buildDocumentTitle,
  buildErrorHead,
  buildPageHead,
  buildRobots,
  buildSiteMeta,
  buildSitemap,
} from '.'

test('gives a page its preview tags and a canonical address on the site domain', () => {
  const head = buildPageHead({
    path: skillPath('nelcota-sidebar'),
    title: 'nelcota-sidebar · NelcotaSkills',
    description: 'Sidebar recolhível.',
  })

  expect(head.links).toEqual([
    { rel: 'canonical', href: 'https://skills.nelcota.com/skills/nelcota-sidebar' },
  ])
  expect(head.meta).toContainEqual({
    property: 'og:url',
    content: 'https://skills.nelcota.com/skills/nelcota-sidebar',
  })
  expect(head.meta).toContainEqual({
    property: 'og:title',
    content: 'nelcota-sidebar · NelcotaSkills',
  })
  expect(head.meta).toContainEqual({ name: 'description', content: 'Sidebar recolhível.' })
})

test('points every preview to the shared picture with its size and the page locale', () => {
  const meta = buildSiteMeta()

  expect(meta).toContainEqual({
    property: 'og:image',
    content: 'https://skills.nelcota.com/og.jpg',
  })
  expect(meta).toContainEqual({ property: 'og:image:width', content: '1200' })
  expect(meta).toContainEqual({ property: 'og:locale', content: 'pt_BR' })
  expect(meta).toContainEqual({ name: 'twitter:card', content: 'summary_large_image' })
})

test('titles an error page and keeps it out of search results', () => {
  expect(buildErrorHead('Página não encontrada').meta).toEqual([
    { title: 'Página não encontrada' },
    { name: 'robots', content: 'noindex' },
  ])
})

test('lists each page once in the sitemap with its full address', () => {
  const sitemap = buildSitemap(['/', skillPath('nelcota-sidebar')])

  expect(sitemap).toStartWith('<?xml version="1.0" encoding="UTF-8"?>')
  expect(sitemap).toContain('<loc>https://skills.nelcota.com/</loc>')
  expect(sitemap).toContain('<loc>https://skills.nelcota.com/skills/nelcota-sidebar</loc>')
  expect(sitemap.match(/<url>/g)).toHaveLength(2)
})

test('escapes characters that would break the sitemap XML', () => {
  expect(buildSitemap(['/a?b=1&c=2'])).toContain(
    '<loc>https://skills.nelcota.com/a?b=1&amp;c=2</loc>',
  )
})

test('lets crawlers in and points them to the sitemap', () => {
  expect(buildRobots()).toBe(
    'User-agent: *\nAllow: /\n\nSitemap: https://skills.nelcota.com/sitemap.xml\n',
  )
})

test('titles the document after a failed route and keeps it out of search results', () => {
  expect(buildDocumentTitle([{ status: 'success' }])).toEqual([
    { title: 'NelcotaSkills · Skills para assistentes de IA' },
  ])
  expect(buildDocumentTitle([{ status: 'success' }, { status: 'notFound' }])).toContainEqual({
    title: 'Página não encontrada · NelcotaSkills',
  })
  expect(buildDocumentTitle([{ status: 'success', _notFound: true }])).toContainEqual({
    name: 'robots',
    content: 'noindex',
  })
  expect(buildDocumentTitle([{ status: 'success' }, { status: 'error' }])).toContainEqual({
    title: 'Algo deu errado · NelcotaSkills',
  })
})
