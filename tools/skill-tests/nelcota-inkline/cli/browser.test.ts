import { expect, test } from 'bun:test'

import { pickTarget, type Target } from '#skills/nelcota-inkline/scripts/cli/browser.ts'

const tab = (url: string, type = 'page'): Target => ({
  url,
  type,
  webSocketDebuggerUrl: `ws://x/${url}`,
})

const tabs = [
  tab('chrome://newtab/'),
  tab('https://mail.example.com/inbox'),
  tab('http://localhost:5173/dashboard#top'),
  tab('file:///C:/app/index.html'),
  tab('https://x.test/sw.js', 'service_worker'),
]

test('--tab picks the tab whose URL contains the text', () => {
  expect(pickTarget(tabs, 'mail', null)?.url).toBe('https://mail.example.com/inbox')
  expect(pickTarget(tabs, 'nothing', null)).toBeNull()
})

test('a URL picks the tab on the same host, or the same file', () => {
  expect(pickTarget(tabs, null, 'http://localhost:5173/settings')?.url).toBe(
    'http://localhost:5173/dashboard#top',
  )
  expect(pickTarget(tabs, null, 'file:///C:/app/index.html#x')?.url).toBe(
    'file:///C:/app/index.html',
  )
})

test('a URL with no tab of its own picks none, so no other tab of the user is navigated away', () => {
  expect(pickTarget(tabs, null, 'http://localhost:3000/')).toBeNull()
})

test('without a URL, the first page that is not a browser page', () => {
  expect(pickTarget(tabs, null, null)?.url).toBe('https://mail.example.com/inbox')
})

test("Edge's and other Chromium builds' own pages are never taken for the user's tab", () => {
  const pages = [tab('edge://newtab/'), tab('brave://settings/'), tab('http://localhost:5173/')]

  expect(pickTarget(pages, null, null)?.url).toBe('http://localhost:5173/')
})
