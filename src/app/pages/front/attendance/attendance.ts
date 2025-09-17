import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MemberService } from '../../../services/member/member';
import { AttendanceService } from '../../../services/attendance/attendance';
import { Member } from '../../../models/Member';

interface CalendarDay {
  date: Date;
  day: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance.html',
  styleUrls: ['./attendance.css']
})
export class Attendance implements OnInit {
  members: Member[] = [];
  filteredMembers: Member[] = [];
  selectedClass: string = 'all';
  searchTerm: string = '';
  
  // Calendar related properties
  currentDate: Date = new Date();
  selectedDate: Date = new Date();
  currentMonth: string = '';
  currentYear: number = 0;
  currentView: 'day' | 'week' | 'month' = 'day';
  weekdays: string[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  weekdaysShort: string[] = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  calendarDays: CalendarDay[] = [];
  
  // Attendance tracking
  attendanceMap: Map<string, Map<number, boolean[]>> = new Map(); // date -> memberId -> attendance array
  
  // Calendar size toggle
  isCalendarExpanded: boolean = false;
  
  constructor(
    private memberService: MemberService,
    private attendanceService: AttendanceService
  ) {}

  ngOnInit(): void {
    this.loadMembers();
    this.initializeCalendar();
  }
  
  loadMembers(): void {
    this.memberService.getAllMembers().subscribe({
      next: (data) => {
        this.members = data;
        this.applyFilters();
        
        // Initialize attendance map for today
        this.initializeAttendanceForDate(this.formatDateKey(this.selectedDate));
      },
      error: (err) => {
        console.error('Error loading members:', err);
      }
    });
  }
  
  initializeCalendar(): void {
    this.updateCalendarMonth(this.selectedDate);
  }
  
  updateCalendarMonth(date: Date): void {
    const year = date.getFullYear();
    const month = date.getMonth();
    
    this.currentMonth = date.toLocaleString('default', { month: 'long' });
    this.currentYear = year;
    
    // Get first day of the month
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    // Get days from previous month to fill calendar
    const daysFromPrevMonth = firstDay.getDay();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    
    // Generate calendar days
    this.calendarDays = [];
    
    // Previous month days
    for (let i = daysInPrevMonth - daysFromPrevMonth + 1; i <= daysInPrevMonth; i++) {
      this.calendarDays.push({
        date: new Date(year, month - 1, i),
        day: i,
        isCurrentMonth: false,
        isToday: this.isToday(new Date(year, month - 1, i))
      });
    }
    
    // Current month days
    for (let i = 1; i <= lastDay.getDate(); i++) {
      this.calendarDays.push({
        date: new Date(year, month, i),
        day: i,
        isCurrentMonth: true,
        isToday: this.isToday(new Date(year, month, i))
      });
    }
    
    // Next month days to fill the grid (6 rows of 7 days = 42 cells)
    const remainingDays = 42 - this.calendarDays.length;
    for (let i = 1; i <= remainingDays; i++) {
      this.calendarDays.push({
        date: new Date(year, month + 1, i),
        day: i,
        isCurrentMonth: false,
        isToday: this.isToday(new Date(year, month + 1, i))
      });
    }
  }
  
  isToday(date: Date): boolean {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  }
  
  isSelectedDate(date: Date): boolean {
    return date.getDate() === this.selectedDate.getDate() &&
           date.getMonth() === this.selectedDate.getMonth() &&
           date.getFullYear() === this.selectedDate.getFullYear();
  }
  
  selectDate(date: Date): void {
    this.selectedDate = date;
    this.initializeAttendanceForDate(this.formatDateKey(date));
    this.applyFilters();
  }
  
  goToToday(): void {
    const today = new Date();
    this.selectDate(today);
    this.updateCalendarMonth(today);
  }
  
  previousMonth(): void {
    const date = new Date(this.currentYear, this.selectedDate.getMonth() - 1, 1);
    this.updateCalendarMonth(date);
  }
  
  nextMonth(): void {
    const date = new Date(this.currentYear, this.selectedDate.getMonth() + 1, 1);
    this.updateCalendarMonth(date);
  }
  
  setView(view: 'day' | 'week' | 'month'): void {
    this.currentView = view;
    // Implement the different view logic if needed
  }
  
  formatDateKey(date: Date): string {
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  }
  
  initializeAttendanceForDate(dateKey: string): void {
    if (!this.attendanceMap.has(dateKey)) {
      const memberAttendance = new Map<number, boolean[]>();
      
      this.members.forEach(member => {
        memberAttendance.set(member.idMember!, Array(8).fill(false));
      });
      
      this.attendanceMap.set(dateKey, memberAttendance);
      
      // In a real app, load attendance data from backend for this date
      // this.loadAttendanceForDate(dateKey);
    }
  }
  
  // Apply all filters (program type and search term)
  applyFilters(): void {
    let result = this.members;
    
    // Filter by program type if not "all"
    if (this.selectedClass !== 'all') {
      result = result.filter(member => 
        member.programType?.toLowerCase() === this.selectedClass.toLowerCase()
      );
    }
    
    // Filter by search term if any
    if (this.searchTerm && this.searchTerm.trim() !== '') {
      const term = this.searchTerm.toLowerCase().trim();
      result = result.filter(member => 
        (member.firstName?.toLowerCase().includes(term) || 
         member.lastName?.toLowerCase().includes(term) || 
         `${member.firstName} ${member.lastName}`.toLowerCase().includes(term) ||
         member.idMember?.toString().includes(term))
      );
    }
    
    this.filteredMembers = result;
  }
  
  filterByClass(classType: string): void {
    this.selectedClass = classType;
    this.applyFilters();
  }
  
  // Check if a member has attended a specific session on the selected date
  isSeancePresent(member: Member, seanceIndex: number): boolean {
    if (!member.idMember) return false;
    
    const dateKey = this.formatDateKey(this.selectedDate);
    const dateMemberMap = this.attendanceMap.get(dateKey);
    if (!dateMemberMap) return false;
    
    const attendance = dateMemberMap.get(member.idMember);
    return attendance ? attendance[seanceIndex] : false;
  }
  
  // Check if a member can attend this session (based on subscription type)
  canAttendSeance(member: Member, seanceIndex: number): boolean {
    // Get subscription type (full = 8 sessions, half = 4 sessions)
    const subscriptionType = this.getSubscriptionType(member);
    
    // If half subscription (4 sessions), only first 4 sessions are available
    if (subscriptionType === 'half' && seanceIndex >= 4) {
      return false;
    }
    
    return true;
  }
  
  // Toggle attendance for a member's session
  toggleAttendance(member: Member, seanceIndex: number): void {
    if (!member.idMember) return;
    
    const dateKey = this.formatDateKey(this.selectedDate);
    const dateMemberMap = this.attendanceMap.get(dateKey);
    if (!dateMemberMap) {
      this.initializeAttendanceForDate(dateKey);
      return;
    }
    
    const memberId = member.idMember;
    let attendance = dateMemberMap.get(memberId);
    
    if (!attendance) {
      attendance = Array(8).fill(false);
      dateMemberMap.set(memberId, attendance);
    }
    
    // Toggle attendance status
    attendance[seanceIndex] = !attendance[seanceIndex];
    
    // Update backend
    this.saveAttendance(member, seanceIndex, attendance[seanceIndex], this.selectedDate);
  }
  
  // Save attendance to backend
  saveAttendance(member: Member, seanceIndex: number, isPresent: boolean, date: Date): void {
    console.log(`Member ${member.firstName} ${member.lastName} (${member.idMember}) - Session ${seanceIndex + 1} on ${date.toLocaleDateString()}: ${isPresent ? 'Present' : 'Absent'}`);
    
    // Example of how to call the service
    /* 
    this.attendanceService.addAttendance({
      present: isPresent,
      date: date,
      sessionNumber: seanceIndex + 1
    }, member.idMember!).subscribe({
      next: () => console.log('Attendance saved successfully'),
      error: (err) => console.error('Error saving attendance', err)
    });
    */
  }
  
  // Get subscription type (full or half)
  getSubscriptionType(member: Member): 'full' | 'half' {
    // TODO: Get actual subscription type from member data
    // For now we'll simulate this with a simple rule
    return member.idMember! % 2 === 0 ? 'full' : 'half';
  }
  
  // Get human-readable subscription label
  getSubscriptionLabel(member: Member): string {
    return this.getSubscriptionType(member) === 'full' ? '8 séances' : '4 séances';
  }
  
  // Get CSS class for subscription badge
  getSubscriptionClass(member: Member): string {
    return this.getSubscriptionType(member) === 'full' ? 'subscription-full' : 'subscription-half';
  }
  
  // Check if member has renewed their subscription
  hasRenewal(member: Member): boolean {
    // This is just a placeholder - in a real app, you would check the subscription history
    // For example purposes, let's say members with ID multiples of 3 have renewals
    return member.idMember! % 3 === 0;
  }
  
  // Check if this session is from a renewal subscription
  isRenewalSession(member: Member, seanceIndex: number): boolean {
    // In a real app, you'd track which sessions are from renewals
    // For demo purposes, let's consider sessions 5-8 as renewal for members with renewals
    return this.hasRenewal(member) && seanceIndex >= 4;
  }
  
  // Get progress width for the subscription progress bar
  getProgressWidth(member: Member): string {
    const totalSessions = this.getTotalSessions(member);
    const attendedSessions = this.getAttendedSessionsCount(member);
    return `${(attendedSessions / totalSessions) * 100}%`;
  }
  
  // Get the number of attended sessions across all dates
  getAttendedSessionsCount(member: Member): number {
    if (!member.idMember) return 0;
    
    let count = 0;
    
    // Count attended sessions across all dates
    this.attendanceMap.forEach(dateMemberMap => {
      const attendance = dateMemberMap.get(member.idMember!);
      if (attendance) {
        count += attendance.filter(a => a).length;
      }
    });
    
    return count;
  }
  
  // Get total sessions available for a member
  getTotalSessions(member: Member): number {
    return this.getSubscriptionType(member) === 'full' ? 8 : 4;
  }
  
  // Get attendance count for a specific date (for calendar indicators)
  getAttendanceCount(date: Date): number {
    const dateKey = this.formatDateKey(date);
    const dateMemberMap = this.attendanceMap.get(dateKey);
    if (!dateMemberMap) return 0;
    
    let count = 0;
    dateMemberMap.forEach(attendance => {
      count += attendance.filter(a => a).length;
    });
    
    return count;
  }
  
  // Get attendance count for the currently selected date
  getDateAttendanceCount(): number {
    return this.getAttendanceCount(this.selectedDate);
  }
  
  // Get total present count for statistics
  getTotalPresent(): number {
    let count = 0;
    this.attendanceMap.forEach(dateMemberMap => {
      dateMemberMap.forEach(attendance => {
        count += attendance.filter(a => a).length;
      });
    });
    return count;
  }
  
  // Get total absent count for statistics
  getTotalAbsent(): number {
    let count = 0;
    this.attendanceMap.forEach(dateMemberMap => {
      dateMemberMap.forEach((attendance, memberId) => {
        // Get the member to determine subscription type
        const member = this.members.find(m => m.idMember === memberId);
        if (member) {
          // Only count absences for sessions that should be available
          const availableSessions = this.getSubscriptionType(member) === 'full' ? 8 : 4;
          count += attendance.slice(0, availableSessions).filter(a => !a).length;
        }
      });
    });
    return count;
  }
  
  toggleCalendarSize(): void {
    this.isCalendarExpanded = !this.isCalendarExpanded;
  }
}