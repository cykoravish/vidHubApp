import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, ChevronRight, Info, RefreshCw, Search, Users } from 'lucide-react'
import { StudentEditor } from '../components/StudentEditor'
import { StudentPhoto } from '../components/StudentPhoto'
import { useAuth } from '../context/AuthContext'
import { ApiError } from '../lib/api'
import { photoUrl } from '../lib/student'
import { classSections } from '../lib/teacher'
import { attendanceService } from '../services/attendance.service'
import type { ClassStudent, StudentRecord } from '../types/attendance.types'

const nameOf = (s: ClassStudent) => s.studentId?.regno?.sname?.trim() || 'Unnamed student'

const byRoll = (a: ClassStudent, b: ClassStudent) =>
  (a.rollNo || 1e9) - (b.rollNo || 1e9) || nameOf(a).localeCompare(nameOf(b))

/** Students of the teacher's own class; /student-update/:enrollmentId opens one of them for editing. */
export default function StudentUpdatePage() {
  const { teacher } = useAuth()
  const navigate = useNavigate()
  const openedDirectly = useLocation().key === 'default' // e.g. the page was refreshed
  const { enrollmentId } = useParams()
  const section = classSections(teacher)[0]
  const teacherId = section ? teacher?._id : undefined

  const [students, setStudents] = useState<ClassStudent[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!teacherId) return
    let cancelled = false
    attendanceService
      .getClassStudents(teacherId)
      .then((res) => {
        if (cancelled) return
        setStudents(
          (res.data ?? [])
            .filter((s) => (!s.status || s.status === 'active') && s.studentId?.regno)
            .sort(byRoll),
        )
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : 'Could not load students.')
      })
    return () => {
      cancelled = true
    }
  }, [teacherId, reloadKey])

  function handleSaved(id: string, { record, rollNo }: { record?: StudentRecord; rollNo?: number | null }) {
    const update = (s: ClassStudent): ClassStudent => ({
      ...s,
      ...(rollNo !== undefined && { rollNo }),
      ...(record && { studentId: { ...s.studentId, regno: record } }),
    })
    setStudents((prev) => prev?.map((s) => (s._id === id ? update(s) : s)).sort(byRoll) ?? prev)
  }

  const editing = enrollmentId ? students?.find((s) => s._id === enrollmentId) : undefined
  if (editing?.studentId?.regno) {
    return (
      <StudentEditor
        key={editing._id}
        student={editing}
        record={editing.studentId.regno}
        onBack={() => (openedDirectly ? navigate('/student-update', { replace: true }) : navigate(-1))}
        onSaved={(change) => handleSaved(editing._id, change)}
      />
    )
  }

  const q = query.trim().toLowerCase()
  const visible = (students ?? []).filter(
    (s) =>
      !q ||
      nameOf(s).toLowerCase().includes(q) ||
      (s.studentId?.admno ?? '').toLowerCase().includes(q) ||
      String(s.rollNo || '') === q,
  )

  return (
    <div className="flex min-h-full flex-col">
      <header className="relative overflow-hidden bg-gradient-to-br from-navy via-brand-900 to-brand-700 px-4 pb-6 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
        <div className="dot-grid pointer-events-none absolute inset-0" />
        <div className="relative">
          <h1 className="text-lg font-bold leading-tight">Student Update</h1>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-brand-200">
            <Users className="h-3.5 w-3.5" />
            {section ? section.label : 'No class assigned'}
            {students && ` · ${students.length} students`}
          </p>
        </div>
      </header>

      <section className="flex-1 px-4 pb-4">
        {!section ? (
          <div className="mt-4 flex gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
            <p className="text-sm leading-relaxed text-ink-soft">
              You need to be a class teacher to update students. Please contact your school administrator.
            </p>
          </div>
        ) : error ? (
          <div className="mt-4 rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-100">
            <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
            <p className="mt-2 text-sm font-semibold">{error}</p>
            <button
              type="button"
              onClick={() => {
                setError(null)
                setStudents(null)
                setReloadKey((k) => k + 1)
              }}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white"
            >
              <RefreshCw className="h-4 w-4" /> Try again
            </button>
          </div>
        ) : students === null ? (
          <div className="mt-4 space-y-2" aria-busy="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-white ring-1 ring-slate-100" />
            ))}
          </div>
        ) : students.length === 0 ? (
          <div className="mt-4 rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-100">
            <p className="text-sm font-semibold">No students found</p>
            <p className="mt-1 text-sm text-ink-soft">There are no active students in {section.label}.</p>
          </div>
        ) : (
          <>
            <div className="sticky top-0 z-10 -mx-4 bg-paper/95 px-4 py-3 backdrop-blur">
              <div className="flex h-11 items-center gap-2 rounded-xl bg-white px-3 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-brand-600/40">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name, roll or admission no."
                  aria-label="Search students"
                  className="w-full bg-transparent text-base outline-none placeholder:text-slate-400"
                />
              </div>
            </div>
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-100">
              {visible.map((s) => (
                <li key={s._id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/student-update/${s._id}`)}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition active:bg-brand-50"
                  >
                    <StudentPhoto
                      src={photoUrl(s.studentId?.regno?.Image)}
                      name={nameOf(s)}
                      className="h-11 w-11 rounded-full text-sm"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{nameOf(s)}</span>
                      <span className="block truncate text-xs text-ink-soft">
                        Roll {s.rollNo || '-'} · Adm. No. {s.studentId?.admno || '-'}
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                </li>
              ))}
              {visible.length === 0 && <li className="py-6 text-center text-sm text-ink-soft">No matching students</li>}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}
