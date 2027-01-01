export type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave'

/** Personal details of a student (the registration record). */
export interface StudentRecord {
  _id: string
  sname?: string
  fname?: string
  mname?: string
  gender?: string
  category?: string
  dob?: string
  age?: number
  mob1?: string
  mob2?: string
  whatAppno?: string
  email?: string
  /** File name only, see photoUrl() in lib/student. */
  Image?: string
}

export interface ClassStudent {
  _id: string // StudentEnrollment id (this is what attendance records use)
  rollNo?: number | null // 0 or null = none yet
  status?: string
  studentId?: {
    admno?: string
    regno?: StudentRecord
  }
}

export interface ClassStudentsResponse {
  success: boolean
  data: ClassStudent[]
}

export interface SavedAttendanceRecord {
  _id: string
  student: string | { _id: string } | null
  status: AttendanceStatus
  remark?: string
}

export interface GetAttendanceResponse {
  success: boolean
  data: SavedAttendanceRecord[]
}

export interface MarkAttendanceRequest {
  session: string
  class: string
  section: string
  date: string // YYYY-MM-DD
  teacherId: string
  records: { student: string; status: AttendanceStatus }[]
  reason?: string
}

export interface MarkAttendanceResponse {
  success: boolean
  data: { date: string; total: number; logged: number }
}
