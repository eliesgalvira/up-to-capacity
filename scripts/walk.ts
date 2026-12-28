/**
 * Walks the built site in a real browser and reports what a reader would
 * notice: script errors, failed requests, broken formulas, sideways scrolling,
 * cut or colliding chart labels, and answers that the checker gets wrong.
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

/** Runs in the page. */
function inspect(): Array<string> {
  const found: Array<string> = []
  const page = document.documentElement
  if (page.scrollWidth > page.clientWidth) {
    found.push(`page is ${page.scrollWidth - page.clientWidth}px too wide`)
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

const visits = SIZES.flatMap((size) =>
  (['light', 'dark'] as const).map((colorScheme) => ({ size, colorScheme })),
)
await Promise.all(
  visits.map(async ({ size, colorScheme }) => {
    const context = await browser.newContext({
      viewport: { width: size.width, height: size.height },
      colorScheme,
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    const drain = listen(page)
    await page.goto(base)
    const links = await page
      .locator('main a[href^="/"]')
      .evaluateAll((nodes) => nodes.map((a) => a.getAttribute('href') ?? ''))
    await page.goto(`${base}/problems`)
    const exercises = await page
      .locator('main a[href^="/problems/"]')
      .evaluateAll((nodes) => nodes.map((a) => a.getAttribute('href') ?? ''))
    const paths = [...new Set(['/', ...links, '/formulas', ...exercises])]
    for (const path of paths) {
      const where = `${path} (${size.name}, ${colorScheme})`
      await page.goto(base + path, { waitUntil: 'load' })
      await page.evaluate(async () => {
        await document.fonts.ready
        // Drawings measure their box, then draw again.
        await new Promise((done) => {
          requestAnimationFrame(() => requestAnimationFrame(done))
        })
      })
      report(where, [...drain(), ...(await page.evaluate(inspect))])
      if (shots !== undefined) {
        const name = path === '/' ? 'home' : path.slice(1).replace('/', '-')
        await page.screenshot({
          path: join(shots, `${size.name}-${colorScheme}-${name}.png`),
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

// Type the shown solution into every numeric field, and a wrong value too.
{
  // Through Vite, because the content uses the `@` alias.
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
  for (const problem of PROBLEMS) {
    for (const [set, width] of [
      [0, 1280],
      [0, 390],
      [3, 390],
      [6, 390],
      [7, 390],
    ] as const) {
      await page.setViewportSize({ width, height: 844 })
      const { parts } = problem.build(chooser(set))
      await page.goto(`${base}/problems/${problem.id}?set=${set}`)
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
          [String(answer.value * 1.5 + 1), 'Incorrect'],
          [right, 'Correct'],
        ] as const) {
          await form.locator('input').fill(text)
          await form.locator('button').click()
          answers += 1
          const said = await form.locator('[aria-live]').innerText()
          if (!said.startsWith(verdict)) {
            report(problem.id, [`"${text}" got "${said}"`])
          }
        }
      }
      const quizzes = page.locator('main [aria-pressed]')
      for (let i = 0; i < (await quizzes.count()); i += 1) {
        await quizzes.nth(i).click()
      }
      for (const name of ['Hint', 'Solution']) {
        const buttons = page.getByRole('button', { name, exact: true })
        while ((await buttons.count()) > 0) {
          await buttons.first().click({ timeout: 4000 })
        }
      }
      report(`${problem.id} set ${set} at ${width}px, solutions open`, [
        ...drain(),
        ...(await page.evaluate(inspect)),
      ])
      if (shots !== undefined && set === 0 && width === 390) {
        await page.screenshot({
          path: join(shots, `solved-${problem.id}.png`),
          fullPage: true,
        })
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
