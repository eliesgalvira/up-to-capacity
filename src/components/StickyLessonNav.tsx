import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { LocalizedLink } from '@/lib/locale.tsx'
import { useLocale } from '@/lib/locale-context.ts'
import { T } from './Tex.tsx'

export interface TocItem {
  readonly id: string
  readonly title: string
  readonly depth: 1 | 2
}

interface RailGeometry {
  readonly height: number
  readonly path: string
  readonly activeTop: number
  readonly activeBottom: number
}

const RAIL_WIDTH = 16
const X_ROOT = 1.5
const X_NESTED = 13.5

function useActiveToc(items: ReadonlyArray<TocItem>) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? '')

  useEffect(() => {
    let frame = 0

    const readActiveId = () => {
      const offset = window.innerWidth >= 1280 ? 112 : 136
      const scrollPosition = window.scrollY + offset
      let next = items[0]?.id ?? ''

      for (const item of items) {
        const element = document.getElementById(item.id)
        if (element === null) continue
        const top = element.getBoundingClientRect().top + window.scrollY
        if (top <= scrollPosition) {
          next = item.id
        } else {
          break
        }
      }

      // When scrolled all the way to the bottom, honor a hash target only if
      // it is actually visible in the viewport; otherwise activate the final item.
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4
      if (atBottom && items.length > 0) {
        const hashId = window.location.hash.slice(1)
        const hashItem = items.find((item) => item.id === hashId)
        if (hashItem !== undefined) {
          const hashEl = document.getElementById(hashItem.id)
          if (hashEl !== null) {
            const rect = hashEl.getBoundingClientRect()
            if (rect.bottom > 0 && rect.top < window.innerHeight) {
              return hashItem.id
            }
          }
        }
        return items[items.length - 1]?.id ?? next
      }

      return next
    }

    const updateActive = () => {
      frame = 0
      const next = readActiveId()
      setActiveId((current) => (current === next ? current : next))
    }

    const scheduleUpdate = () => {
      if (frame !== 0) return
      frame = window.requestAnimationFrame(updateActive)
    }

    scheduleUpdate()
    const article = document.querySelector('main article')
    const observer =
      article === null ? null : new ResizeObserver(scheduleUpdate)
    if (article !== null && observer !== null) {
      observer.observe(article)
    }
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate)
    window.addEventListener('hashchange', scheduleUpdate)

    return () => {
      if (frame !== 0) {
        window.cancelAnimationFrame(frame)
      }
      observer?.disconnect()
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
      window.removeEventListener('hashchange', scheduleUpdate)
    }
  }, [items])

  const resolvedActiveId = items.some((item) => item.id === activeId)
    ? activeId
    : (items[0]?.id ?? '')

  return [resolvedActiveId, setActiveId] as const
}

function ProgressCircle({
  value,
  total,
}: {
  readonly value: number
  readonly total: number
}) {
  const size = 18
  const strokeWidth = 1.6
  const radius = size / 2 - strokeWidth
  const circumference = 2 * Math.PI * radius
  const progress = (Math.max(0, value) / Math.max(1, total)) * circumference

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${size} ${size}`}
      className="size-[18px] shrink-0 text-rate-ink"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        stroke="currentColor"
        strokeOpacity={0.22}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        stroke="currentColor"
        strokeDasharray={circumference}
        strokeDashoffset={circumference - progress}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        className="transition-[stroke-dashoffset] duration-200 motion-reduce:transition-none"
      />
    </svg>
  )
}

function AlignLeftIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <line x1="2" y1="3.5" x2="14" y2="3.5" />
      <line x1="2" y1="8" x2="10.5" y2="8" />
      <line x1="2" y1="12.5" x2="12.5" y2="12.5" />
    </svg>
  )
}

function ChevronDownIcon({ open }: { readonly open: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
        open ? 'rotate-180 text-rate-ink' : ''
      }`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 6l4 4 4-4" />
    </svg>
  )
}

function buildSteppedRail(
  list: HTMLOListElement,
  items: ReadonlyArray<TocItem>,
  activeId: string,
): RailGeometry | null {
  const listRect = list.getBoundingClientRect()
  if (listRect.height <= 0) return null

  const measured: Array<{
    readonly id: string
    readonly x: number
    readonly top: number
    readonly bottom: number
  }> = []

  for (const item of items) {
    const anchor = list.querySelector<HTMLAnchorElement>(
      `a[data-toc-id="${item.id}"]`,
    )
    if (anchor === null) continue
    const rect = anchor.getBoundingClientRect()
    const styles = window.getComputedStyle(anchor)
    const pt = Number.parseFloat(styles.paddingTop) || 0
    const pb = Number.parseFloat(styles.paddingBottom) || 0
    const top = Math.max(1, rect.top - listRect.top + pt)
    const bottom = Math.min(
      listRect.height - 1,
      rect.bottom - listRect.top - pb,
    )
    if (!Number.isFinite(top) || !Number.isFinite(bottom) || bottom <= top) {
      continue
    }
    measured.push({
      id: item.id,
      x: item.depth === 1 ? X_ROOT : X_NESTED,
      top,
      bottom,
    })
  }

  const first = measured[0]
  if (first === undefined) return null

  const commands: Array<string> = [
    `M ${first.x} ${first.top.toFixed(1)}`,
    `L ${first.x} ${first.bottom.toFixed(1)}`,
  ]

  for (let i = 1; i < measured.length; i += 1) {
    const prev = measured[i - 1]
    const curr = measured[i]
    if (prev === undefined || curr === undefined) continue
    if (curr.x === prev.x) {
      commands.push(`L ${curr.x} ${curr.bottom.toFixed(1)}`)
    } else {
      commands.push(
        `L ${prev.x} ${prev.bottom.toFixed(1)}`,
        `L ${curr.x} ${curr.top.toFixed(1)}`,
        `L ${curr.x} ${curr.bottom.toFixed(1)}`,
      )
    }
  }

  const active = measured.find((m) => m.id === activeId) ?? first
  return {
    height: Math.ceil(listRect.height),
    path: commands.join(' '),
    activeTop: Math.max(0, active.top - 1),
    activeBottom: Math.min(Math.ceil(listRect.height), active.bottom + 1),
  }
}

function TocList({
  items,
  activeId,
  onSelect,
}: {
  readonly items: ReadonlyArray<TocItem>
  readonly activeId: string
  readonly onSelect?: (id: string) => void
}) {
  const { pathname } = useLocation()
  const containerRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const [rail, setRail] = useState<RailGeometry | null>(null)

  useEffect(() => {
    const container = containerRef.current
    const list = listRef.current
    if (container === null || list === null) return

    let frame = 0

    const measure = () => {
      frame = 0
      const next = buildSteppedRail(list, items, activeId)
      if (next !== null) {
        setRail(next)
      }

      const active = list.querySelector<HTMLAnchorElement>(
        `a[data-toc-id="${activeId}"]`,
      )
      if (active === null) return

      const activeRect = active.getBoundingClientRect()
      const containerRect = container.getBoundingClientRect()
      const activeTop = activeRect.top - containerRect.top + container.scrollTop
      const activeBottom = activeTop + activeRect.height
      const visibleTop = container.scrollTop
      const visibleBottom = visibleTop + container.clientHeight
      const scrollMargin = 28
      const reduceMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches

      if (
        activeTop < visibleTop + scrollMargin ||
        activeBottom > visibleBottom - scrollMargin
      ) {
        container.scrollTo({
          top: Math.max(
            0,
            activeTop - container.clientHeight / 2 + active.offsetHeight / 2,
          ),
          behavior: reduceMotion ? 'auto' : 'smooth',
        })
      }
    }

    const schedule = () => {
      if (frame !== 0) return
      frame = window.requestAnimationFrame(measure)
    }

    const observer = new ResizeObserver(schedule)
    observer.observe(list)
    schedule()
    document.fonts.addEventListener('loadingdone', schedule)
    window.addEventListener('resize', schedule)

    return () => {
      if (frame !== 0) {
        window.cancelAnimationFrame(frame)
      }
      observer.disconnect()
      document.fonts.removeEventListener('loadingdone', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [items, activeId])

  const bottomInset =
    rail === null ? 0 : Math.max(0, rail.height - rail.activeBottom)

  return (
    <div
      ref={containerRef}
      data-toc-container="true"
      className="relative max-h-[50vh] overflow-y-auto py-2 [scrollbar-width:none] xl:max-h-[calc(100dvh-9rem)]"
    >
      <div className="relative">
        {rail === null ? null : (
          <>
            <svg
              width={RAIL_WIDTH}
              height={rail.height}
              viewBox={`0 0 ${RAIL_WIDTH} ${rail.height}`}
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0"
            >
              <path
                d={rail.path}
                fill="none"
                stroke="var(--line-strong)"
                strokeOpacity={0.45}
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div
              data-toc-track="true"
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 transition-[clip-path] duration-200 ease-out motion-reduce:transition-none"
              style={{
                width: RAIL_WIDTH,
                height: rail.height,
                clipPath: `inset(${rail.activeTop.toFixed(1)}px 0px ${bottomInset.toFixed(1)}px 0px)`,
              }}
            >
              <svg
                width={RAIL_WIDTH}
                height={rail.height}
                viewBox={`0 0 ${RAIL_WIDTH} ${rail.height}`}
                aria-hidden="true"
                className="block"
              >
                <path
                  d={rail.path}
                  fill="none"
                  stroke="var(--rate)"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </>
        )}
        <ol ref={listRef} className="relative flex flex-col">
          {items.map((item) => {
            const active = item.id === activeId
            return (
              <li key={item.id} className="relative">
                <LocalizedLink
                  to={{ pathname, hash: `#${item.id}` }}
                  data-toc-id={item.id}
                  aria-current={active ? 'location' : undefined}
                  onClick={() => {
                    onSelect?.(item.id)
                  }}
                  className={`block py-1.5 pr-2 text-[0.875rem] leading-[1.45] transition-colors ${
                    item.depth === 1 ? 'pl-4' : 'pl-7'
                  } ${
                    active
                      ? 'font-medium text-rate-ink'
                      : 'text-soft hover:text-ink'
                  }`}
                >
                  <T>{item.title}</T>
                </LocalizedLink>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}

export function StickyLessonNav({
  items,
  variant,
}: {
  readonly items: ReadonlyArray<TocItem>
  readonly variant: 'desktop' | 'mobile'
}) {
  const { t } = useLocale()
  const [activeId, setActiveId] = useActiveToc(items)
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeId),
  )
  const heading = t('En esta página', 'On this page')
  const activeTitle = items[activeIndex]?.title ?? heading

  if (variant === 'mobile') {
    return (
      <div className="sticky top-14 z-20 border-b border-line bg-page/95 backdrop-blur-sm xl:hidden">
        <button
          ref={triggerRef}
          type="button"
          className="flex h-11 w-full items-center gap-2.5 px-4 text-left text-[0.9rem] text-soft sm:px-6"
          aria-expanded={open}
          aria-controls="lesson-toc-popover"
          aria-label={t(
            `En esta página: sección ${activeIndex + 1} de ${items.length}, ${activeTitle.replace(/\$/g, '')}`,
            `On this page: section ${activeIndex + 1} of ${items.length}, ${activeTitle.replace(/\$/g, '')}`,
          )}
          onClick={() => {
            setOpen((current) => !current)
          }}
        >
          <ProgressCircle value={activeIndex + 1} total={items.length} />
          <span className="shrink-0 font-mono text-xs tabular-nums">
            {activeIndex + 1}/{items.length}
          </span>
          <span className="min-w-0 flex-1 truncate text-ink">
            {open ? heading : <T>{activeTitle}</T>}
          </span>
          <ChevronDownIcon open={open} />
        </button>

        {open ? (
          <div
            id="lesson-toc-popover"
            className="border-t border-line bg-page px-4 pb-2 sm:px-6"
          >
            <TocList
              items={items}
              activeId={activeId}
              onSelect={(id) => {
                setActiveId(id)
                setOpen(false)
              }}
            />
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <nav
      aria-label={heading}
      className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] flex-col pt-10 pb-8 xl:flex"
    >
      <div className="mb-3 flex items-center gap-2 text-soft">
        <AlignLeftIcon />
        <p className="text-[0.875rem] font-medium">{heading}</p>
      </div>
      <TocList items={items} activeId={activeId} onSelect={setActiveId} />
    </nav>
  )
}
