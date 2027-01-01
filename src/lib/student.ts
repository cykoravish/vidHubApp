import { env } from '../config/env'
import type { ClassStudent, StudentRecord } from '../types/attendance.types'

/** All are on the student's record, except rollNo, which belongs to the class (enrollment) and is saved separately. */
const FIELDS = [
  'sname', 'rollNo', 'gender', 'category', 'dob', 'age', 'fname', 'mname', 'mob1', 'mob2', 'whatAppno', 'email',
] as const
export type StudentField = (typeof FIELDS)[number]
export type StudentForm = Record<StudentField, string>
export type StudentErrors = Partial<Record<StudentField, string>>

const MOBILE = /^[6-9]\d{9}$/
const EMAIL = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/ // same as the server
const ISO_DATE = /^\d{4}-\d{2}-\d{2}/
const PHOTO_MAX_SIDE = 1000

export function photoUrl(image?: string): string | null {
  return image ? `${env.apiBaseUrl}/uploads/studentImage/${encodeURIComponent(image)}` : null
}

/** The server may hold the date as "2015-05-03" or as a long date text; the input needs YYYY-MM-DD. */
function dobValue(raw = ''): string {
  const value = raw.trim()
  if (ISO_DATE.test(value)) return value.slice(0, 10)
  const d = new Date(value)
  if (!value || Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function toStudentForm(record: StudentRecord, rollNo: ClassStudent['rollNo']): StudentForm {
  const values = { ...record, rollNo: rollNo || undefined }
  const form = Object.fromEntries(FIELDS.map((f) => [f, String(values[f] ?? '')])) as StudentForm
  return { ...form, dob: dobValue(record.dob) }
}

export function changedFields(form: StudentForm, original: StudentForm): StudentField[] {
  return FIELDS.filter((f) => form[f].trim() !== original[f].trim())
}

/** Completed years, or '' when that is less than 1 (the server needs at least 1). */
export function ageFromDob(dob: string, today: string): string {
  if (!dob) return ''
  const years = Number(today.slice(0, 4)) - Number(dob.slice(0, 4)) - (today.slice(5) < dob.slice(5) ? 1 : 0)
  return years >= 1 ? String(years) : ''
}

export function validateStudent(form: StudentForm): StudentErrors {
  const errors: StudentErrors = {}
  const required: [StudentField, string][] = [
    ['sname', 'Student name'],
    ['gender', 'Gender'],
    ['category', 'Category'],
    ['fname', "Father's name"],
    ['mname', "Mother's name"],
    ['mob1', 'Mobile 1'],
    ['whatAppno', 'WhatsApp number'],
  ]
  for (const [field, label] of required) if (!form[field].trim()) errors[field] = `${label} is required.`
  if (!(Number(form.age) >= 1)) errors.age = 'Enter the age (1 or more).'
  for (const field of ['mob1', 'mob2', 'whatAppno'] as const) {
    if (form[field] && !MOBILE.test(form[field])) errors[field] = 'Enter a valid 10-digit mobile number.'
  }
  if (form.email.trim() && !EMAIL.test(form.email.trim())) errors.email = 'Enter a valid email address.'
  return errors
}

/** Phone photos are often over the server's 2 MB limit, so send a smaller JPEG. */
export async function shrinkPhoto(file: File): Promise<File> {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')
  ctx.fillStyle = '#fff' // a transparent PNG would turn black in a JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
  if (!blob) throw new Error('Could not convert the photo')
  return new File([blob], 'photo.jpg', { type: 'image/jpeg' })
}
