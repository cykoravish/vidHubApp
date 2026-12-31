import { useEffect, useState } from 'react'
import { AlertCircle, CalendarDays, Clock, RefreshCw } from 'lucide-react'
import { timetableService, type TimetablePeriod } from '../services/timetable.service'
import { ApiError } from '../lib/api'

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
const fmt = (t: string) => {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

export default function TimetablePage() {
  const [periods, setPeriods] = useState<TimetablePeriod[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let cancelled = false
    timetableService
      .mine()
      .then((res) => !cancelled && setPeriods(res.data ?? []))
      .catch((err) => !cancelled && setError(err instanceof ApiError ? err.message : 'Could not load timetable.'))
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(id)
  }, [])

  const nowMin = now.getHours() * 60 + now.getMinutes()
  const today = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="flex min-h-full flex-col">
      <header className="relative overflow-hidden bg-gradient-to-br from-navy via-brand-900 to-brand-700 px-4 pb-6 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
        <div className="dot-grid pointer-events-none absolute inset-0" />
        <div className="relative">
          <h1 className="text-lg font-bold leading-tight">My Timetable</h1>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-brand-200">
            <CalendarDays className="h-3.5 w-3.5" /> {today}
          </p>
        </div>
      </header>

      <section className="flex-1 px-4 py-4">
        {error ? (
          <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-100">
            <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
            <p className="mt-2 text-sm font-semibold">{error}</p>
            <button
              onClick={() => {
                setError(null)
                setPeriods(null)
                setReloadKey((k) => k + 1)
              }}
              className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white"
            >
              <RefreshCw className="h-4 w-4" /> Try again
            </button>
          </div>
        ) : periods === null ? (
          <div className="space-y-2" aria-busy="true">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-white ring-1 ring-slate-100" />
            ))}
          </div>
        ) : periods.length === 0 ? (
          <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-100">
            <Clock className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold">No periods assigned</p>
            <p className="mt-1 text-xs text-ink-soft">Your school admin has not assigned any subjects to you yet.</p>
          </div>
        ) : (
          <ol className="relative space-y-2.5 border-l-2 border-slate-200 pl-4">
            {periods.map((p, i) => {
              const timed = Boolean(p.from && p.to)
              const live = timed && nowMin >= toMin(p.from) && nowMin < toMin(p.to)
              const done = timed && nowMin >= toMin(p.to)
              return (
                <li key={i} className="relative">
                  <span
                    className={`absolute -left-[23px] top-4 h-3 w-3 rounded-full border-2 border-paper ${
                      live ? 'bg-emerald-500' : done ? 'bg-slate-300' : 'bg-brand-600'
                    }`}
                  />
                  <div
                    className={`rounded-xl bg-white px-3 py-2.5 shadow-sm ring-1 ${
                      live ? 'ring-2 ring-emerald-400' : 'ring-slate-100'
                    } ${done ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold text-brand-700">
                        {timed ? `${fmt(p.from)} – ${fmt(p.to)}` : 'Time not set'}
                        {p.label && <span className="ml-1.5 font-medium text-ink-soft">· {p.label}</span>}
                      </p>
                      {live && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          Now
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-sm font-semibold">
                      {p.subName || p.subCode}
                      {p.subCode && p.subName && <span className="ml-1 text-[11px] font-medium text-ink-soft">({p.subCode})</span>}
                    </p>
                    <p className="text-xs text-ink-soft">
                      Class {p.className} - {p.sectionName}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </section>
    </div>
  )
}
