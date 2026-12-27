import { useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'

const listeners = new Set<() => void>()

/** The theme lives on <html data-theme>, set before first paint in index.html. */
function read(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, read, () => 'light')
}

export function toggleTheme(): void {
  const next = read() === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = next
  document.cookie = `theme=${next}; path=/; max-age=31536000; samesite=lax`
  listeners.forEach((listener) => {
    listener()
  })
}
