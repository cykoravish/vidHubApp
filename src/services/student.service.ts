import { api } from '../lib/api'
import type { StudentRecord } from '../types/attendance.types'

export const studentService = {
  /** `form` = the changed fields and, optionally, an `Image` file. Works only for the teacher's own class. */
  update(regId: string, form: FormData) {
    return api<{ success: boolean; message: string; data: StudentRecord }>(
      `/school-settings/update-student/${encodeURIComponent(regId)}`,
      { method: 'PUT', body: form },
    )
  },
}
