import { useState } from 'react'
import { initials } from '../lib/teacher'

/** Photo, or the initials when there is none or it can't be loaded. `className` sets size and shape. */
export function StudentPhoto({ src, name, className }: { src: string | null; name: string; className: string }) {
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null)
  if (src && src !== brokenSrc) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        onError={() => setBrokenSrc(src)}
        className={`shrink-0 object-cover ring-1 ring-slate-200 ${className}`}
      />
    )
  }
  return (
    <span className={`flex shrink-0 items-center justify-center bg-brand-100 font-bold text-brand-700 ${className}`}>
      {initials(name)}
    </span>
  )
}
