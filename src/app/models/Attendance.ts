import { Member } from './Member';

export interface Attendance {
  idAttendance?: number;
  date: string;
  activityType: string;
  member?: Member;
}
