import { api } from '../lib/api'
import type { StudentRecord } from '../types/attendance.types'

export const studentService = {
  /** `null` clears the roll number. Fails if another student of the class has it. Own class only. */
  updateRoll(enrollmentId: string, rollNo: number | null) {
    return api<{ success: boolean; message: string }>('/school-settings/class-students/update-rollno', {
      method: 'PUT',
      body: { students: [{ enrollmentId, rollNo }] },
    })
  },
  /** `form` = the changed fields and, optionally, an `Image` file. Works only for the teacher's own class. */
  update(regId: string, form: FormData) {
    return api<{ success: boolean; message: string; data: StudentRecord }>(
      `/school-settings/update-student/${encodeURIComponent(regId)}`,
      { method: 'PUT', body: form },
    )
  },
}
