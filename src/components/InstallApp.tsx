import { Download, Share } from 'lucide-react'
import { installApp, useInstallMode } from '../lib/installApp'

/** Install button. Shows nothing when the app is installed or the browser cannot install it. */
export function InstallApp({ className = '' }: { className?: string }) {
  const mode = useInstallMode()

  if (mode === 'prompt') {
    return (
      <button
        type="button"
        onClick={installApp}
        className={`flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-brand-200 bg-brand-50 text-sm font-semibold text-brand-800 transition active:scale-[0.98] ${className}`}
      >
        <Download className="h-4 w-4" /> Install app
      </button>
    )
  }

  if (mode === 'ios') {
    return (
      <p
        className={`flex items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-[13px] leading-snug text-brand-900 ${className}`}
      >
        <Share className="h-5 w-5 shrink-0" />
        <span>
          To install this app, tap <b>Share</b>, then <b>Add to Home Screen</b>.
        </span>
      </p>
    )
  }

  return null
}
