import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Attendance } from '../../models/Attendance';

@Injectable({
  providedIn: 'root'
})
export class AttendanceService {

private baseUrl = '/api/attendance';

  constructor(private http: HttpClient) {}

addAttendance(attendance: Attendance, memberId: number): Observable<Attendance> {
  return this.http.post<Attendance>(`${this.baseUrl}/member/${memberId}/add`, attendance);
}

  getAttendanceByMember(memberId: number): Observable<Attendance[]> {
    return this.http.get<Attendance[]>(`${this.baseUrl}/member/${memberId}`);
  }

  getAllAttendance(): Observable<Attendance[]> {
    return this.http.get<Attendance[]>(`${this.baseUrl}/all`);
  }
  // 🗑️ Delete attendance by ID
  deleteAttendance(idAttendance: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/delete/${idAttendance}`);
  }
}
