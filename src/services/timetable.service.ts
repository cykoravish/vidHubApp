import { api } from '../lib/api'

export interface TimetablePeriod {
  className: string
  sectionName: string
  subName: string
  subCode: string
  label: string
  from: string
  to: string
}

export const timetableService = {
  mine() {
    return api<{ success: boolean; data: TimetablePeriod[] }>('/api/teachers/my-timetable')
  },
}
