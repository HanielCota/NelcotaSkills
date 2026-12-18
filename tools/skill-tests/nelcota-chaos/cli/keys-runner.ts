// Presses keys in one real Chromium and prints what the page did, as JSON. Spawned by keys.test.ts: the test runtime
// replaces fetch with the test DOM's, which cannot reach the browser's DevTools port.

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { openPage, type Page } from '#skills/nelcota-chaos/scripts/cli/page.ts'
import {
  findBrowser,
  launchBrowser,
  listTargets,
  pickTarget,
} from '#skills/nelcota-chaos/scripts/kit/browser.ts'
import { connectCdp } from '#skills/nelcota-chaos/scripts/kit/cdp.ts'

const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Keys</title></head><body>
<div id="pop" popover>Menu</div>
<dialog id="dlg"><p>Dialog</p></dialog>
<form id="form"><input id="q" aria-label="Search"><button>Go</button></form>
<script>document.getElementById('form').addEventListener('submit', (event) => { event.preventDefault(); document.body.dataset.sent = 'yes' })</script>
</body></html>`

const pressAll = async (page: Page) => {
  await page.evaluate(`document.getElementById('pop').showPopover()`)
  await page.press('Escape')

  const popoverOpen = await page.evaluate(
    `document.getElementById('pop').matches(':popover-open')`,
  )

  await page.evaluate(`document.getElementById('dlg').showModal()`)
  await page.press('Escape')

  const dialogOpen = await page.evaluate(`document.getElementById('dlg').open`)

  await page.act({ focus: '#q' })
  await page.press('a')
  await page.press('Enter')

  return {
    popoverOpen,
    dialogOpen,
    typed: await page.evaluate(`document.getElementById('q').value`),
    sent: await page.evaluate(`document.body.dataset.sent ?? 'no'`),
  }
}

const main = async () => {
  const executable = findBrowser(null)

  if (executable === null) throw new Error('no Chromium')

  const dir = mkdtempSync(join(tmpdir(), 'chaos-keys-'))
  const browser = await launchBrowser(executable, 'nelcota-chaos-')

  try {
    const target = pickTarget(await listTargets(browser.http), null, null)

    if (target === null) throw new Error('no tab')

    const cdp = await connectCdp(target.webSocketDebuggerUrl)
    const page = await openPage(cdp)
    const file = join(dir, 'keys.html')

    writeFileSync(file, PAGE)
    await page.setViewport(800, 600)
    await page.navigate(pathToFileURL(file).href)
    process.stdout.write(JSON.stringify(await pressAll(page)))
    cdp.close()
  } finally {
    await browser.close()
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
  }
}

await main()
