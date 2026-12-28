/**
 * Walks the built site in a real browser in both Spanish (`es`) and English (`en`)
 * and reports what a reader would notice: script errors, failed requests,
 * broken formulas, sideways scrolling, cut or colliding chart labels, TOC rail
 * & language persistence, and answers that the checker gets wrong.
 *
 * Usage: pnpm build && pnpm walk [folder for screenshots]
 * CHROMIUM_PATH picks an installed browser. SITE_URL walks a deployed site.
 */
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, type Page } from 'playwright'
import { preview, runnerImport } from 'vite'
import type * as ProblemTypes from '../src/content/problem-types.ts'
import type * as ProblemBank from '../src/content/problems.ts'

const shots = process.argv[2]
const executablePath = process.env.CHROMIUM_PATH
const deployed = process.env.SITE_URL

const SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'laptop', width: 1088, height: 768 },
  { name: 'desktop', width: 1440, height: 900 },
] as const

const LOCALES = ['es', 'en'] as const
type Locale = (typeof LOCALES)[number]

const withLang = (path: string, locale: Locale): string => {
  if (locale === 'es') {
    return path
  }
  const [pathname = '', rest = ''] = path.split('?')
  const params = new URLSearchParams(rest)
  params.set('lang', 'en')
  return `${pathname}?${params.toString()}`
}

/** Runs in the page. */
function inspect(): Array<string> {
  const found: Array<string> = []
  const page = document.documentElement
  if (page.scrollWidth > page.clientWidth) {
    found.push(`page is ${page.scrollWidth - page.clientWidth}px too wide`)
  }
  const header = document.querySelector('header')
  if (header !== null && header.scrollWidth > header.clientWidth + 1) {
    found.push(
      `header overflows by ${header.scrollWidth - header.clientWidth}px`,
    )
  }
  if (document.querySelector('.katex-error') !== null) {
    found.push('broken formula')
  }
  for (const box of document.querySelectorAll('.katex-display')) {
    const holder = box.closest('.scroll-x') ?? box
    if (holder.scrollWidth > holder.clientWidth + 1) {
      found.push(
        `formula scrolls: ${box.querySelector('annotation')?.textContent?.slice(0, 60) ?? ''}`,
      )
    }
  }
  for (const table of document.querySelectorAll(
    'main table:not(details table)',
  )) {
    const holder = table.parentElement
    if (holder !== null && holder.scrollWidth > holder.clientWidth + 1) {
      found.push(`table scrolls: ${table.querySelector('th')?.innerText ?? ''}`)
    }
  }
  if (/NaN|undefined|Infinity/.test(document.body.innerText)) {
    found.push('NaN, undefined or Infinity in the text')
  }
  for (const svg of document.querySelectorAll('main svg')) {
    const frame = svg.getBoundingClientRect()
    const labels = [...svg.querySelectorAll('text')]
      .map((node) => ({
        text: node.textContent ?? '',
        box: node.getBoundingClientRect(),
        turned: node.getAttribute('transform')?.includes('rotate') ?? false,
      }))
      .filter((l) => l.text.trim() !== '' && l.box.width > 0)
    for (const { text, box } of labels) {
      if (
        box.left < frame.left - 1.5 ||
        box.right > frame.right + 1.5 ||
        box.top < frame.top - 3 ||
        box.bottom > frame.bottom + 3
      ) {
        found.push(`label cut: "${text}"`)
      }
    }
    labels.forEach((a, i) => {
      for (const b of labels.slice(i + 1)) {
        const w =
          Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left)
        const h =
          Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top)
        // Line boxes are taller than the letters, so allow a little overlap.
        if (w > 2 && h > 0.35 * Math.min(a.box.height, b.box.height)) {
          found.push(`labels collide: "${a.text}" and "${b.text}"`)
        }
      }
    })
    for (const shape of svg.querySelectorAll('path, line, circle, rect')) {
      for (const { name, value } of shape.attributes) {
        if (/NaN|Infinity|undefined/.test(value)) {
          found.push(`bad ${name} on a ${shape.tagName}`)
        }
      }
    }
  }
  return [...new Set(found)]
}

const server =
  deployed === undefined
    ? await preview({ preview: { port: 4599, strictPort: true } })
    : undefined
const base = deployed ?? 'http://localhost:4599'
const browser = await chromium.launch(
  executablePath === undefined ? {} : { executablePath },
)
if (shots !== undefined) {
  await mkdir(shots, { recursive: true })
}

const problems: Array<string> = []
const known = new Set<string>()
/** Reports each finding once per page, at the first place it shows up. */
const report = (where: string, what: ReadonlyArray<string>) => {
  for (const line of what) {
    const key = `${where.split(',')[0] ?? ''} ${line}`
    if (known.has(key)) {
      continue
    }
    known.add(key)
    problems.push(`${where}: ${line}`)
    console.log(`- ${where}: ${line}`)
  }
}

function listen(page: Page): () => Array<string> {
  let seen: Array<string> = []
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      seen.push(`console ${message.type()}: ${message.text()}`)
    }
  })
  page.on('pageerror', (error) => seen.push(`exception: ${error.message}`))
  page.on('requestfailed', (r) => {
    // Leaving a page cancels what it was still loading.
    if (r.failure()?.errorText !== 'net::ERR_ABORTED') {
      seen.push(`request failed: ${r.url()}`)
    }
  })
  page.on('response', (r) => {
    if (r.status() >= 400) {
      seen.push(`status ${r.status()}: ${r.url()}`)
    }
  })
  return () => {
    const out = seen
    seen = []
    return out
  }
}

let controls = 0
let answers = 0
let readings = 0

const visits = LOCALES.flatMap((locale) =>
  SIZES.flatMap((size) =>
    (['light', 'dark'] as const).map((colorScheme) => ({
      locale,
      size,
      colorScheme,
    })),
  ),
)

await Promise.all(
  visits.map(async ({ locale, size, colorScheme }) => {
    const context = await browser.newContext({
      viewport: { width: size.width, height: size.height },
      colorScheme,
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    const drain = listen(page)
    await page.goto(base + withLang('/', locale))
    const links = await page
      .locator('main a[href^="/"]')
      .evaluateAll((nodes) =>
        nodes.map((a) => (a.getAttribute('href') ?? '').split('?')[0] ?? ''),
      )
    await page.goto(base + withLang('/problems', locale))
    const exercises = await page
      .locator('main a[href^="/problems/"]')
      .evaluateAll((nodes) =>
        nodes.map((a) => (a.getAttribute('href') ?? '').split('?')[0] ?? ''),
      )
    const paths = [...new Set(['/', ...links, '/formulas', ...exercises])]
    for (const rawPath of paths) {
      const path = withLang(rawPath, locale)
      const where = `[${locale}] ${rawPath} (${size.name}, ${colorScheme})`
      await page.goto(base + path, { waitUntil: 'load' })
      await page.evaluate(async () => {
        await document.fonts.ready
        // Drawings measure their box, then draw again.
        await new Promise((done) => {
          requestAnimationFrame(() => requestAnimationFrame(done))
        })
      })
      const docLang = await page.evaluate(() => document.documentElement.lang)
      const extra: Array<string> = []
      if (docLang !== locale) {
        extra.push(
          `document.documentElement.lang is "${docLang}", expected "${locale}"`,
        )
      }
      report(where, [...drain(), ...extra, ...(await page.evaluate(inspect))])
      if (shots !== undefined && locale === 'es') {
        const name =
          rawPath === '/' ? 'home' : rawPath.slice(1).replace('/', '-')
        await page.screenshot({
          path: join(
            shots,
            `${locale}-${size.name}-${colorScheme}-${name}.png`,
          ),
          fullPage: true,
        })
      }
      if (colorScheme === 'dark') {
        continue
      }
      // Derivations and tables, opened together.
      await page.locator('main details').evaluateAll((nodes) => {
        for (const node of nodes) {
          node.setAttribute('open', '')
        }
      })
      report(`${where}, all open`, [
        ...drain(),
        ...(await page.evaluate(inspect)),
      ])
      // Every slider at both ends, then every choice of every selector.
      const sliders = page.locator('main input[type=range]')
      for (let i = 0; i < (await sliders.count()); i += 1) {
        const slider = sliders.nth(i)
        const label = await slider.evaluate((node) =>
          node instanceof HTMLInputElement
            ? (node.labels?.[0]?.querySelector('annotation')?.textContent ??
              node.labels?.[0]?.textContent ??
              '')
            : '',
        )
        for (const key of ['Home', 'End']) {
          await slider.press(key)
          controls += 1
          report(`${where}, slider "${label}" at ${key}`, [
            ...drain(),
            ...(await page.evaluate(inspect)),
          ])
        }
      }
      // All sliders at the same end at once.
      for (const key of ['Home', 'End']) {
        for (let i = 0; i < (await sliders.count()); i += 1) {
          await sliders.nth(i).press(key)
        }
        report(`${where}, every slider at ${key}`, [
          ...drain(),
          ...(await page.evaluate(inspect)),
        ])
      }
      // The reading under the pointer must stay on the page.
      const plots = page.locator('main svg.chart rect[style*="touch-action"]')
      for (let i = 0; i < (await plots.count()); i += 1) {
        await plots.nth(i).scrollIntoViewIfNeeded()
        const box = await plots.nth(i).boundingBox()
        for (const share of box === null ? [] : [0.02, 0.4, 0.55, 0.98]) {
          await page.mouse.move(
            (box?.x ?? 0) + share * (box?.width ?? 0),
            (box?.y ?? 0) + 40,
          )
          const reading = page.locator(
            'main figure .pointer-events-none.absolute',
          )
          const tip =
            (await reading.count()) === 0 ? null : await reading.boundingBox()
          readings += tip === null ? 0 : 1
          report(`${where}, chart ${i} at ${share}`, [
            ...drain(),
            ...(await page.evaluate(inspect)),
            ...(tip !== null && (tip.x < 0 || tip.x + tip.width > size.width)
              ? ['reading leaves the page']
              : []),
          ])
        }
      }
      const toggles = page.locator(
        'main figure button, main figure fieldset label',
      )
      for (let i = 0; i < (await toggles.count()); i += 1) {
        const toggle = toggles.nth(i)
        if (await toggle.isEnabled()) {
          const label = await toggle.innerText()
          await toggle.click()
          controls += 1
          report(`${where}, button "${label}"`, [
            ...drain(),
            ...(await page.evaluate(inspect)),
          ])
        }
      }
    }
    await context.close()
  }),
)

// Verify language toggle persistence, reload, hash/TOC jumps, and mobile TOC drawer.
{
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  const drain = listen(page)
  await page.goto(`${base}/gaussian`, { waitUntil: 'load' })
  const esLang = await page.evaluate(() => document.documentElement.lang)
  if (esLang !== 'es') {
    report('locale-flow', [`expected es on /gaussian, got ${esLang}`])
  }
  const desktopToc = page.locator('aside nav[aria-label="En esta página"]')
  if ((await desktopToc.count()) === 0) {
    report('locale-flow', ['Spanish desktop TOC rail missing on /gaussian'])
  }
  const railPath = await desktopToc
    .locator('svg path')
    .first()
    .getAttribute('d')
  if (railPath === null || railPath.trim() === '') {
    report('locale-flow', ['Spanish desktop TOC SVG rail path is empty'])
  }
  // Switch to EN via header toggle and verify persistence across TOC jump, nav, and reload.
  await page.locator('header a[lang="en"]').click()
  await page.waitForURL(/\?lang=en/)
  await page.waitForFunction(() => document.documentElement.lang === 'en')
  const enTocLinks = page.locator('aside a[data-toc-id]')
  await enTocLinks.nth(1).click()
  await page.waitForURL(/\/gaussian\?lang=en#/)
  await page.reload({ waitUntil: 'load' })
  if (!page.url().includes('lang=en')) {
    report('locale-flow', ['?lang=en lost after reload'])
  }
  await page.locator('header nav a[href^="/problems"]').click()
  await page.waitForURL(/\/problems\?lang=en/)
  await page.getByRole('button', { name: 'All three parts' }).click()
  await page.waitForURL(/lang=en/)
  // Switch back to ES on mobile viewport and test mobile TOC drawer.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${base}/fast-fading`, { waitUntil: 'load' })
  const mobileTocBtn = page.locator(
    'button[aria-controls="lesson-toc-popover"]',
  )
  await mobileTocBtn.click()
  const popover = page.locator('#lesson-toc-popover')
  if ((await popover.count()) === 0) {
    report('locale-flow', ['Spanish mobile TOC drawer failed to open'])
  }
  report('locale-flow (mobile TOC open)', [
    ...drain(),
    ...(await page.evaluate(inspect)),
  ])
  await popover.locator('a[data-toc-id]').nth(1).click()
  if (!page.url().includes('#')) {
    report('locale-flow', ['Spanish mobile TOC jump did not update hash'])
  }
  // Verify header fits at 360px on an active nav page (bold underlined "Problemas").
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto(`${base}/problems`, { waitUntil: 'load' })
  report('locale-flow (360px header)', [
    ...drain(),
    ...(await page.evaluate(inspect)),
  ])
  // Verify selecting an Ask quiz option and toggling language preserves the right verdict.
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`${base}/fading`, { waitUntil: 'load' })
  await page.getByRole('button', { name: '20 dB más' }).click()
  await page.locator('header a[lang="en"]').click()
  await page.waitForFunction(() => document.documentElement.lang === 'en')
  const quizText = await page
    .locator('main [role="group"] [aria-live]')
    .innerText()
  if (!quizText.startsWith('Correct.')) {
    report('locale-flow', [
      `quiz verdict changed after locale switch: "${quizText}"`,
    ])
  }
  // Verify switching language on a ProblemPage preserves typed input and open hints.
  await page.goto(`${base}/problems/umbrella?set=0`, { waitUntil: 'load' })
  await page.locator('main form input').first().fill('0.99')
  await page.getByRole('button', { name: 'Pista' }).first().click()
  await page.locator('header a[lang="en"]').click()
  await page.waitForFunction(() => document.documentElement.lang === 'en')
  const keptValue = await page.locator('main form input').first().inputValue()
  const hideHintCount = await page
    .getByRole('button', { name: 'Hide hint' })
    .count()
  if (keptValue !== '0.99' || hideHintCount !== 1) {
    report('locale-flow', [
      `problem progress lost on locale switch: value="${keptValue}", hideHint=${hideHintCount}`,
    ])
  }
  await context.close()
}

// Type the shown solution into every numeric field, and a wrong value too, in both locales.
{
  const alias = {
    resolve: { alias: { '@': new URL('../src', import.meta.url).pathname } },
  }
  const { chooser } = (
    await runnerImport<typeof ProblemTypes>(
      './src/content/problem-types.ts',
      alias,
    )
  ).module
  const { PROBLEMS } = (
    await runnerImport<typeof ProblemBank>('./src/content/problems.ts', alias)
  ).module
  const page = await browser.newPage()
  const drain = listen(page)
  for (const locale of LOCALES) {
    const rightPrefix = locale === 'es' ? 'Correcto' : 'Correct'
    const wrongPrefix = locale === 'es' ? 'Incorrecto' : 'Incorrect'
    const buttonNames =
      locale === 'es'
        ? (['Pista', 'Solución'] as const)
        : (['Hint', 'Solution'] as const)
    const sets =
      locale === 'es'
        ? ([
            [0, 1280],
            [0, 390],
            [3, 390],
            [6, 390],
          ] as const)
        : ([
            [0, 1280],
            [0, 390],
          ] as const)
    for (const problem of PROBLEMS) {
      for (const [set, width] of sets) {
        await page.setViewportSize({ width, height: 844 })
        const { parts } = problem.build(chooser(set), locale)
        await page.goto(
          base + withLang(`/problems/${problem.id}?set=${set}`, locale),
        )
        const forms = page.locator('main form')
        let at = 0
        for (const { answer } of parts) {
          if (answer.kind !== 'number') {
            continue
          }
          const form = forms.nth(at)
          at += 1
          const right = answer.value.toFixed(answer.digits)
          for (const [text, verdict] of [
            [String(answer.value * 1.5 + 1), wrongPrefix],
            [right, rightPrefix],
          ] as const) {
            await form.locator('input').fill(text)
            await form.locator('button').click()
            answers += 1
            const said = await form.locator('[aria-live]').innerText()
            if (!said.startsWith(verdict)) {
              report(`[${locale}] ${problem.id}`, [`"${text}" got "${said}"`])
            }
          }
        }
        const quizzes = page.locator('main [aria-pressed]')
        for (let i = 0; i < (await quizzes.count()); i += 1) {
          await quizzes.nth(i).click()
        }
        for (const name of buttonNames) {
          const buttons = page.getByRole('button', { name, exact: true })
          while ((await buttons.count()) > 0) {
            await buttons.first().click({ timeout: 4000 })
          }
        }
        report(
          `[${locale}] ${problem.id} set ${set} at ${width}px, solutions open`,
          [...drain(), ...(await page.evaluate(inspect))],
        )
        if (
          shots !== undefined &&
          locale === 'es' &&
          set === 0 &&
          width === 390
        ) {
          await page.screenshot({
            path: join(shots, `solved-${locale}-${problem.id}.png`),
            fullPage: true,
          })
        }
      }
    }
  }
}

await browser.close()
await server?.close()
console.log(
  `${controls} control changes, ${readings} chart readings and ${answers} typed answers, ${problems.length} problems`,
)
process.exitCode = problems.length === 0 ? 0 : 1
