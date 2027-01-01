import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, Camera, Check, Loader2 } from 'lucide-react'
import { ApiError } from '../lib/api'
import {
  ageFromDob,
  changedFields,
  photoUrl,
  shrinkPhoto,
  toStudentForm,
  validateStudent,
  type StudentErrors,
  type StudentField,
} from '../lib/student'
import { todayISO } from '../lib/teacher'
import { studentService } from '../services/student.service'
import type { ClassStudent, StudentRecord } from '../types/attendance.types'
import { StudentPhoto } from './StudentPhoto'

const PHONE_FIELDS: StudentField[] = ['mob1', 'mob2', 'whatAppno']

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
      <legend className="sr-only">{title}</legend>
      <p aria-hidden="true" className="mb-3 text-sm font-bold">{title}</p>
      <div className="space-y-3.5">{children}</div>
    </fieldset>
  )
}

interface Props {
  student: ClassStudent
  record: StudentRecord
  onBack: () => void
  onSaved: (change: { record?: StudentRecord; rollNo?: number | null }) => void
}

export function StudentEditor({ student, record, onBack, onSaved }: Props) {
  const original = toStudentForm(record, student.rollNo)
  const [form, setForm] = useState(original)
  const [errors, setErrors] = useState<StudentErrors>({})
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const topRef = useRef<HTMLDivElement>(null)

  // The list and this form share one scroll area: start at the top, not where the list was.
  useEffect(() => {
    topRef.current?.scrollIntoView() // braces matter: newer browsers return a promise, which is not a cleanup function
  }, [])
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.preview) }, [photo])

  const changed = changedFields(form, original)
  const dirty = changed.length > 0 || photo !== null

  function set(field: StudentField, value: string) {
    const next = PHONE_FIELDS.includes(field)
      ? value.replace(/\D/g, '').slice(0, 10)
      : field === 'age'
        ? value.replace(/\D/g, '').slice(0, 2)
        : field === 'rollNo'
          ? value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 4)
          : value
    setForm((prev) => ({
      ...prev,
      [field]: next,
      ...(field === 'dob' ? { age: ageFromDob(next, todayISO()) || prev.age } : {}),
    }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
    setMessage(null)
    setJustSaved(false)
  }

  async function choosePhoto(file: File | undefined) {
    if (!file) return
    setMessage(null)
    setJustSaved(false)
    try {
      const small = await shrinkPhoto(file)
      setPhoto({ file: small, preview: URL.createObjectURL(small) })
    } catch {
      setMessage('This photo could not be opened. Please choose a JPG or PNG photo.')
    }
  }

  async function save() {
    const found = validateStudent(form)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      setMessage('Please fix the highlighted fields.')
      document.getElementById(`st-${first}`)?.focus()
      return
    }
    const details = changed.filter((f) => f !== 'rollNo')
    const body = new FormData()
    details.forEach((f) => body.append(f, form[f].trim()))
    if (photo) body.append('Image', photo.file)
    setSaving(true)
    setMessage(null)
    try {
      // First, because it is the one that can be refused (number already taken): then nothing is saved.
      if (changed.includes('rollNo')) {
        const rollNo = Number(form.rollNo) || null
        try {
          await studentService.updateRoll(student._id, rollNo)
        } catch (err) {
          if (err instanceof ApiError && err.status === 409) {
            const taken = `Roll number ${rollNo} is already given to another student.`
            setErrors({ rollNo: taken })
            setMessage(taken)
            return
          }
          throw err
        }
        onSaved({ rollNo })
      }
      if (details.length > 0 || photo) {
        const res = await studentService.update(record._id, body)
        onSaved({ record: res.data })
        setForm(toStudentForm(res.data, Number(form.rollNo)))
        setPhoto(null)
      }
      setJustSaved(true)
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : 'Could not save the changes.')
    } finally {
      setSaving(false)
    }
  }

  function back() {
    if (!dirty || window.confirm('Leave without saving your changes?')) onBack()
  }

  const control = (field: StudentField) => ({
    id: `st-${field}`,
    value: form[field],
    disabled: saving,
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `st-${field}-error` : undefined,
    onChange: (e: { target: { value: string } }) => set(field, e.target.value),
    // 16px text: a smaller size makes iPhones zoom in on focus
    className: `h-11 w-full min-w-0 rounded-xl border bg-white px-3 text-base outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 disabled:opacity-60 ${
      errors[field] ? 'border-red-400' : 'border-slate-200'
    }`,
  })

  const field = (name: StudentField, label: string, input: ReactNode, required = false) => (
    <div className="min-w-0">
      <label htmlFor={`st-${name}`} className="mb-1 block text-xs font-semibold text-ink-soft">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {input}
      {errors[name] && (
        <p id={`st-${name}-error`} className="mt-1 text-xs font-medium text-red-600">{errors[name]}</p>
      )}
    </div>
  )

  return (
    <div ref={topRef} className="flex min-h-full flex-col">
      <header className="flex items-center gap-2 bg-gradient-to-br from-navy via-brand-900 to-brand-700 px-2 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
        <button
          type="button"
          onClick={back}
          aria-label="Back to students"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-95"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight">{record.sname || 'Student'}</h1>
          <p className="text-xs text-brand-200">
            Adm. No. {student.studentId?.admno || '-'} · Roll {student.rollNo || '-'}
          </p>
        </div>
      </header>

      <form
        id="student-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (dirty && !saving) void save()
        }}
        className="flex-1 space-y-3 p-4"
      >
        <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
          <StudentPhoto
            src={photo?.preview ?? photoUrl(record.Image)}
            name={form.sname}
            className="h-20 w-20 rounded-2xl text-2xl"
          />
          <div>
            <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand-50 px-4 text-sm font-semibold text-brand-700 transition focus-within:ring-2 focus-within:ring-brand-600 active:scale-95">
              <Camera className="h-4 w-4" /> Change photo
              <input
                type="file"
                accept="image/*"
                disabled={saving}
                className="sr-only"
                onChange={(e) => {
                  void choosePhoto(e.target.files?.[0])
                  e.target.value = '' // so the same photo can be chosen again
                }}
              />
            </label>
            {photo && <p className="mt-1.5 text-xs text-ink-soft">New photo is saved with the changes.</p>}
          </div>
        </div>

        <Group title="Student">
          {field('sname', 'Student name', <input {...control('sname')} autoComplete="off" />, true)}
          {field('rollNo', 'Roll number', <input {...control('rollNo')} inputMode="numeric" autoComplete="off" />)}
          <div className="grid grid-cols-2 gap-3">
            {field(
              'gender',
              'Gender',
              <select {...control('gender')}>
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>,
              true,
            )}
            {field(
              'category',
              'Category',
              <select {...control('category')}>
                <option value="">Select</option>
                <option value="general">General</option>
                <option value="obc">OBC</option>
                <option value="sc">SC</option>
                <option value="st">ST</option>
              </select>,
              true,
            )}
          </div>
          <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-3">
            {field('dob', 'Date of birth', <input {...control('dob')} type="date" max={todayISO()} />)}
            {field('age', 'Age', <input {...control('age')} inputMode="numeric" />, true)}
          </div>
        </Group>

        <Group title="Parents">
          {field('fname', "Father's name", <input {...control('fname')} autoComplete="off" />, true)}
          {field('mname', "Mother's name", <input {...control('mname')} autoComplete="off" />, true)}
        </Group>

        <Group title="Contact">
          {field('mob1', 'Mobile 1', <input {...control('mob1')} type="tel" autoComplete="off" />, true)}
          {field('mob2', 'Mobile 2', <input {...control('mob2')} type="tel" autoComplete="off" />)}
          {field('whatAppno', 'WhatsApp number', <input {...control('whatAppno')} type="tel" autoComplete="off" />, true)}
          {field('email', 'Email', <input {...control('email')} type="email" autoComplete="off" />)}
        </Group>
      </form>

      <div className="sticky bottom-0 border-t border-slate-200 bg-white/95 px-4 py-2 backdrop-blur">
        {message && (
          <p role="alert" className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{message}</p>
        )}
        <button
          type="submit"
          form="student-form"
          disabled={saving || !dirty}
          className={`flex h-11 w-full items-center justify-center gap-1.5 rounded-xl text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed ${
            justSaved
              ? 'bg-emerald-600 text-white'
              : 'bg-gradient-to-r from-brand-700 to-brand-900 text-white disabled:bg-slate-200 disabled:bg-none disabled:text-slate-500'
          }`}
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Saving…
            </>
          ) : justSaved ? (
            <>
              <Check className="h-4 w-4" /> Details saved
            </>
          ) : dirty ? (
            'Save changes'
          ) : (
            'No changes to save'
          )}
        </button>
      </div>
    </div>
  )
}
