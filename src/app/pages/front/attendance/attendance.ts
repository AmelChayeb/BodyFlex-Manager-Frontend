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
  
  // Attendance records
  attendanceRecords: any[] = [];
  
  constructor(
    private memberService: MemberService,
    private attendanceService: AttendanceService
  ) {}

  ngOnInit(): void {
    this.initializeCalendar();
    this.loadMembers();
    // Remove loadAttendanceForDate from here - it's called in loadMembers
  }

  loadMembers(): void {
    this.memberService.getAllMembers().subscribe({
      next: (data) => {
        this.members = data;
        this.applyFilters();
        
        // Only load attendance after members are loaded
        this.loadAttendanceForDate(this.selectedDate);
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
  }

  // Load real data from backend for this date
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  this.loadAttendanceForDate(date);
}

loadAttendanceForDate(date: Date): void {
  const dateKey = this.formatDateKey(date);
  const formattedDate = date.toISOString().split('T')[0]; // Format as YYYY-MM-DD

  this.attendanceService.getAllAttendance().subscribe({
    next: (attendances) => {
      const memberAttendance = new Map<number, boolean[]>();

      // Initialize all members with false attendance
      this.members.forEach(member => {
        memberAttendance.set(member.idMember!, Array(8).fill(false));
      });

      // Process attendances that match the selected date
      attendances.forEach(att => {
        // Compare with formattedDate
        if (att.date === formattedDate && att.member && att.member.idMember) {
          const memberId = att.member.idMember;
          // Get existing array or create a new one
          const arr = memberAttendance.get(memberId) || Array(8).fill(false);
          // Ensure sessionNumber is within bounds
          if (att.sessionNumber >= 1 && att.sessionNumber <= 8) {
            arr[att.sessionNumber - 1] = att.present;
            memberAttendance.set(memberId, arr);
          }
        }
      });

      this.attendanceMap.set(dateKey, memberAttendance);
      console.log(`✅ Attendance loaded for ${dateKey}`, memberAttendance);
    },
    error: (err) => console.error('❌ Error loading attendance:', err)
  });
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
    
    return true; // All 8 sessions should be available for full subscription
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
    
    // Check current state to determine if we're adding or removing attendance
    const currentlyPresent = attendance[seanceIndex];
    
    if (currentlyPresent) {
      // Delete the attendance record
      this.deleteAttendance(member, seanceIndex);
    } else {
      // Add new attendance record
      this.saveAttendance(member, seanceIndex, true, this.selectedDate);
    }
    
    // Toggle the visual state immediately for responsiveness
    attendance[seanceIndex] = !attendance[seanceIndex];
  }
  
  // Delete attendance from backend
  deleteAttendance(member: Member, seanceIndex: number): void {
    const formattedDate = this.selectedDate.toISOString().split('T')[0];
    const sessionNumber = seanceIndex + 1;
    
    // First find the attendance record ID
    this.attendanceService.getAllAttendance().subscribe({
      next: (attendances) => {
        // Find the specific attendance record to delete
        const attendanceToDelete = attendances.find(att => 
          att.date === formattedDate && 
          att.sessionNumber === sessionNumber && 
          att.member && 
          att.member.idMember === member.idMember &&
          att.activityType === (member.programType || 'General')
        );
        
        if (attendanceToDelete && attendanceToDelete.idAttendance) {
          // Delete the found attendance
          this.attendanceService.deleteAttendance(attendanceToDelete.idAttendance).subscribe({
            next: () => console.log('✅ Attendance deleted successfully'),
            error: (err) => console.error('❌ Error deleting attendance:', err)
          });
        } else {
          console.warn('⚠️ Could not find attendance record to delete');
        }
      },
      error: (err) => console.error('❌ Error finding attendance to delete:', err)
    });
  }
  
  // Save attendance to backend
  saveAttendance(member: Member, seanceIndex: number, isPresent: boolean, date: Date): void {
    const attendanceRecord = {
      present: isPresent,
      date: date.toISOString().split('T')[0], // Use YYYY-MM-DD format
      sessionNumber: seanceIndex + 1,
      activityType: member.programType || 'General'
    };

    this.attendanceService.addAttendance(attendanceRecord, member.idMember!).subscribe({
      next: () => console.log('✅ Attendance saved successfully'),
      error: (err) => console.error('❌ Error saving attendance:', err)
    });
  }
  
  // Get subscription type (full or half)
  getSubscriptionType(member: Member): 'full' | 'half' {
    // TODO: Get actual subscription type from member data
    // Replace the placeholder logic with actual subscription data
    // For now, let's consider all members to have full subscription
    return 'full';  // Changed from the modulo-based approach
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
    // Remove the incorrect renewal logic - we shouldn't mark sessions 5-8 as renewal
    // In a real app, you'd track which sessions are from actual renewals
    return false; // Changed from the previous logic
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