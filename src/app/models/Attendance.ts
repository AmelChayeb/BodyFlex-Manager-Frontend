import { Member } from './Member';

export interface Attendance {
  Date: string | number | Date;
  idAttendance?: number;
  date: string;
  activityType: string;
  member?: Member;
}
