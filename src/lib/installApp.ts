import { useSyncExternalStore } from 'react'

// Chrome fires this event when the app can be installed. TypeScript has no type for it.
interface InstallPromptEvent extends Event {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let promptEvent: InstallPromptEvent | null = null
const listeners = new Set<() => void>()

function setPrompt(event: InstallPromptEvent | null) {
  promptEvent = event
  listeners.forEach((notify) => notify())
}

// The event comes once, early in the page load, so main.tsx imports this file to catch it.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  setPrompt(e as InstallPromptEvent)
})
window.addEventListener('appinstalled', () => setPrompt(null))

const isInstalled =
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

// iPhones and iPads have no install event. New iPads say they are a Mac, but have a touch screen.
const isIos =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** 'prompt': the browser can install the app. 'ios': the user has to add it by hand. */
export function useInstallMode(): 'prompt' | 'ios' | null {
  const canPrompt = useSyncExternalStore(subscribe, () => promptEvent !== null)
  if (isInstalled) return null
  if (canPrompt) return 'prompt'
  return isIos ? 'ios' : null
}

/** Opens the browser's own install dialog. An event can be used only once. */
export async function installApp() {
  const event = promptEvent
  if (!event) return
  setPrompt(null)
  await event.prompt()
}
