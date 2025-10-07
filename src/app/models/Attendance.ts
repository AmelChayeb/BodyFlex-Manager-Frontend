import { Member } from './Member';

export interface Attendance {
  idAttendance?: number;
  date: string;
  activityType: string;
  present: boolean;
  sessionNumber: number;
  member?: Member;
}
