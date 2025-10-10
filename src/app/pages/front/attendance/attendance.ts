import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MemberService } from '../../../services/member/member';
import { AttendanceService } from '../../../services/attendance/attendance';
import { Member } from '../../../models/Member';
import { forkJoin, map, Observable, of } from 'rxjs';
// Only import your model Subscription
import { Subscription } from '../../../models/Subscription';
import { SubscriptionOffer } from '../../../models/SubscriptionOffer';
import { ProgramType } from '../../../models/ProgramType';
import { Attendance as AttendanceModel } from '../../../models/Attendance';
import { Status } from '../../../models/Status';
import { Duration } from '../../../models/Duration';

// Member extended with subscriptions and active program types
interface MemberWithSubscriptions extends Member {
  subscriptions?: Subscription[];
  activePrograms?: string[];
}

// Calendar day model for rendering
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
  // Member data
  members: MemberWithSubscriptions[] = [];
  filteredMembers: MemberWithSubscriptions[] = [];
  selectedClass: string = 'all'; // filter: activity type or 'all'
  searchTerm: string = '';

  // Calendar state
  currentDate: Date = new Date();
  selectedDate: Date = new Date();
  currentMonth: string = '';
  currentYear: number = 0;
  currentView: 'day' | 'week' | 'month' = 'day';
  weekdays: string[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  weekdaysShort: string[] = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  calendarDays: CalendarDay[] = [];

  // Attendance tracking: dateKey -> activityType -> memberId -> boolean[8]
  attendanceMap: Map<string, Map<string, Map<number, boolean[]>>> = new Map();

  // Keep subscriptions per member for quick access
  memberSubscriptionsMap: Map<number, Subscription[]> = new Map();

  // UI state
  isCalendarExpanded: boolean = false;
  showHistoricalData: boolean = false; // Track if we want to show historical data

  // Attendance tracking history
  allHistoricalAttendance: Map<string, AttendanceModel[]> = new Map(); // Store all historical attendance

  constructor(
    private memberService: MemberService,
    private attendanceService: AttendanceService
  ) {}

  ngOnInit(): void {
    this.initializeCalendar();
    this.loadMembersWithSubscriptions();
  }

  /*******************************
   * Members + subscriptions load
   ******************************/
  /**
   * Modified loadMembersWithSubscriptions method to correctly track active programs
   */
  loadMembersWithSubscriptions(): void {
    this.memberService.getAllMembers().subscribe({
      next: (members) => {
        // Create an array of observables to fetch subscriptions for each member
        const subscriptionRequests = members.map(member => {
          if (member.idMember) {
            return this.memberService.getSubscriptionsByMember(member.idMember).pipe(
              map((subscriptions: any) => {
                // Filter out musculation subscriptions before storing
                const nonMusculationSubscriptions = subscriptions.filter((sub: any) => 
                  sub.offer?.type?.toUpperCase() !== 'MUSCULATION'
                );
                
                // Store only non-musculation subscriptions for this member
                this.memberSubscriptionsMap.set(member.idMember!, nonMusculationSubscriptions);
                
                // Extract program types ONLY from active subscriptions
                const activePrograms = new Set<string>();
                
                // Only add program types from active subscriptions
                nonMusculationSubscriptions.forEach((sub: any) => {
                  if (sub.status === 'ACTIVE' && sub.offer && sub.offer.type) {
                    activePrograms.add(sub.offer.type.toUpperCase());
                  }
                });
                
                // Return enhanced member object
                return {
                  ...member,
                  subscriptions: nonMusculationSubscriptions,
                  activePrograms: Array.from(activePrograms)
                } as MemberWithSubscriptions;
              })
            );
          }
          return of({
            ...member,
            subscriptions: [],
            activePrograms: []
          } as MemberWithSubscriptions);
        });

        // Wait for all subscription requests to complete
        forkJoin(subscriptionRequests).subscribe({
          next: (membersWithSubscriptions) => {
            // Filter out members who have no active programs after removing musculation
            this.members = membersWithSubscriptions.filter(member => 
              member.activePrograms && member.activePrograms.length > 0
            );
            this.applyFilters();
            
            // Initialize attendance skeleton for selected date
            const dateKey = this.formatDateKey(this.selectedDate);
            this.initializeAttendanceForDate(dateKey);
            this.loadAttendanceForDate(this.selectedDate);
          },
          error: (err) => {
            console.error('Error fetching member subscriptions', err);
            // Filter out members with only musculation program type
            this.members = members
              .filter(m => m.programType?.toString() !== 'MUSCULATION')
              .map(m => ({
                ...m,
                subscriptions: [],
                activePrograms: m.programType ? [m.programType.toString()] : []
              } as MemberWithSubscriptions));
            
            this.applyFilters();
            const dateKey = this.formatDateKey(this.selectedDate);
            this.initializeAttendanceForDate(dateKey);
            this.loadAttendanceForDate(this.selectedDate);
          }
        });
      },
      error: (err) => {
        console.error('Error loading members:', err);
        // Filter out members with musculation program type
        this.members = this.members
          .filter(m => m.programType?.toString() !== 'MUSCULATION')
          .map(m => ({
            ...m,
            subscriptions: [],
            activePrograms: m.programType ? [m.programType.toString()] : []
          } as MemberWithSubscriptions));
        
        this.applyFilters();
        const dateKey = this.formatDateKey(this.selectedDate);
        this.initializeAttendanceForDate(dateKey);
        this.loadAttendanceForDate(this.selectedDate);
      }
    });
  }

  /*******************************
   * Calendar helpers
   ******************************/
  initializeCalendar(): void {
    this.updateCalendarMonth(this.currentDate);
  }

  updateCalendarMonth(date: Date): void {
    const year = date.getFullYear();
    const month = date.getMonth();
    
    this.currentMonth = date.toLocaleString('default', { month: 'long' });
    this.currentYear = year;
    
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const startingDayOfWeek = firstDayOfMonth.getDay();
    
    // Get days from previous month
    const daysFromPrevMonth = startingDayOfWeek;
    const prevMonth = new Date(year, month, 0);
    const prevMonthDays = prevMonth.getDate();
    
    this.calendarDays = [];
    
    // Add days from previous month
    for (let i = prevMonthDays - daysFromPrevMonth + 1; i <= prevMonthDays; i++) {
      const dayDate = new Date(year, month - 1, i);
      this.calendarDays.push({
        date: dayDate,
        day: i,
        isCurrentMonth: false,
        isToday: this.isToday(dayDate)
      });
    }
    
    // Add days from current month
    for (let i = 1; i <= lastDayOfMonth.getDate(); i++) {
      const dayDate = new Date(year, month, i);
      this.calendarDays.push({
        date: dayDate,
        day: i,
        isCurrentMonth: true,
        isToday: this.isToday(dayDate)
      });
    }
    
    // Add days from next month to complete the grid (6 rows x 7 columns = 42 cells)
    const remainingDays = 42 - this.calendarDays.length;
    for (let i = 1; i <= remainingDays; i++) {
      const dayDate = new Date(year, month + 1, i);
      this.calendarDays.push({
        date: dayDate,
        day: i,
        isCurrentMonth: false,
        isToday: this.isToday(dayDate)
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
    this.selectedDate = new Date(date); // Create a new date object to avoid reference issues
    // No need to initialize here, it's handled in loadAttendanceForDate
    this.loadAttendanceForDate(date);
  }

  goToToday(): void {
    this.selectedDate = new Date();
    this.currentDate = new Date();
    this.updateCalendarMonth(this.currentDate);
    const dateKey = this.formatDateKey(this.selectedDate);
    this.initializeAttendanceForDate(dateKey);
  }

  previousMonth(): void {
    this.currentDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() - 1, 1);
    this.updateCalendarMonth(this.currentDate);
  }

  nextMonth(): void {
    this.currentDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() + 1, 1);
    this.updateCalendarMonth(this.currentDate);
  }

  setView(view: 'day' | 'week' | 'month'): void {
    this.currentView = view;
  }

  formatDateKey(date: Date): string {
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  }

  toggleCalendarSize(): void {
    this.isCalendarExpanded = !this.isCalendarExpanded;
  }

  /*******************************
   * Attendance skeleton + load
   ******************************/
  initializeAttendanceForDate(dateKey: string): void {
    this.initializeAttendanceMapForDate(dateKey);
    // Do NOT call loadAttendanceForDate here - it's called explicitly elsewhere
  }

  loadAttendanceForDate(date: Date): void {
    const dateKey = this.formatDateKey(date);
    const formattedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    
    // Load all attendance records
    this.attendanceService.getAllAttendance().subscribe({
      next: (allAttendances) => {
        // Group all attendance by date for historical tracking
        this.allHistoricalAttendance = new Map();
        allAttendances.forEach(att => {
          if (att.date && att.activityType.toUpperCase() !== 'MUSCULATION') {
            if (!this.allHistoricalAttendance.has(att.date)) {
              this.allHistoricalAttendance.set(att.date, []);
            }
            this.allHistoricalAttendance.get(att.date)!.push(att);
          }
        });
        
        // Clear the attendance map to rebuild it
        this.attendanceMap.clear();
        
        // Get today's date for comparison (to identify future dates)
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const selectedDate = new Date(formattedDate);
        selectedDate.setHours(0, 0, 0, 0);
        const isFutureDate = selectedDate > today;
        
        // Process attendance data
        this.allHistoricalAttendance.forEach((attendances, dateStr) => {
          // Determine if we should include this date's attendance records:
          // 1. If it's the selected date, always include
          // 2. If selected date is in the future, include all past dates
          const recordDate = new Date(dateStr);
          recordDate.setHours(0, 0, 0, 0);
          
          const isSelectedDate = dateStr === formattedDate;
          const isPastDate = recordDate < selectedDate;
          
          if (isSelectedDate || (isFutureDate && isPastDate)) {
            // Create a date key for this attendance date
            const recordDateKey = this.formatDateKey(recordDate);
            
            // Initialize the attendance map for this date
            if (!this.attendanceMap.has(recordDateKey)) {
              this.initializeAttendanceMapForDate(recordDateKey);
            }
            
            const activityDateMap = this.attendanceMap.get(recordDateKey)!;
            
            // Process each attendance record for this date
            attendances.forEach(attendance => {
              if (!attendance.member || !attendance.member.idMember) return;
              
              const activityType = attendance.activityType.toUpperCase();
              const memberId = attendance.member.idMember;
              const sessionIndex = attendance.sessionNumber - 1;
              
              // Ensure we have a map for this activity type
              if (!activityDateMap.has(activityType)) {
                activityDateMap.set(activityType, new Map<number, boolean[]>());
              }
              
              // Get the member map for this activity
              const memberMap = activityDateMap.get(activityType)!;
              
              // Get or create attendance array for this member
              if (!memberMap.has(memberId)) {
                memberMap.set(memberId, Array(8).fill(false));
              }
              
              // Update attendance
              const attendanceArray = memberMap.get(memberId)!;
              if (sessionIndex >= 0 && sessionIndex < 8) {
                attendanceArray[sessionIndex] = attendance.present;
              }
            });
          }
        });
        
        // Initialize map for selected date if not already created
        if (!this.attendanceMap.has(dateKey)) {
          this.initializeAttendanceMapForDate(dateKey);
        }
        
        // Refresh UI after loading attendance
        this.applyFilters();
      },
      error: (err) => {
        console.error('Error loading attendance:', err);
      }
    });
  }

  // Add helper method to initialize attendance map for a date without triggering another load
  initializeAttendanceMapForDate(dateKey: string): void {
    // Create a new map for this date if it doesn't exist
    if (!this.attendanceMap.has(dateKey)) {
      const activityTypeMap = new Map<string, Map<number, boolean[]>>();
      
      // Get all unique activity types from all members
      const activityTypes = new Set<string>();
      this.members.forEach(member => {
        if (member.activePrograms) {
          member.activePrograms.forEach(program => {
            // Exclude musculation program
            if (program.toString().toUpperCase() !== 'MUSCULATION') {
              activityTypes.add(program.toString().toUpperCase());
            }
          });
        }
      });
      
      // Initialize each activity type with empty member attendance
      activityTypes.forEach(activityType => {
        const memberAttendance = new Map<number, boolean[]>();
        activityTypeMap.set(activityType, memberAttendance);
      });
      
      this.attendanceMap.set(dateKey, activityTypeMap);
    }
  }
  
  /*******************************
   * Filtering
   ******************************/
  applyFilters(): void {
    let filtered = [...this.members];

    // If filtering by a specific class, keep members that have that program (history toggle does NOT restrict availability)
    if (this.selectedClass !== 'all') {
      filtered = filtered.filter(member =>
        member.activePrograms?.some(p => p.toLowerCase() === this.selectedClass.toLowerCase())
      );
    }

    // Filter by search term
    if (this.searchTerm && this.searchTerm.trim() !== '') {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(member =>
        (member.firstName || '').toLowerCase().includes(term) ||
        (member.lastName || '').toLowerCase().includes(term) ||
        (`${member.firstName || ''} ${member.lastName || ''}`).toLowerCase().includes(term) ||
        (member.idMember?.toString() || '').includes(term)
      );
    }

    // If history toggle is OFF and we're in "all" programs, only show members available on selectedDate
    if (!this.showHistoricalData && this.selectedClass === 'all') {
      filtered = filtered.filter(member => this.isMemberAvailableOnDate(member, this.selectedDate));
    }

    // When showHistoricalData is true we intentionally do not filter out unavailable members
    this.filteredMembers = filtered;
  }

isMemberAvailableOnDate(member: MemberWithSubscriptions, date: Date): boolean {
    if (!member?.idMember) return false;

    // Prefer activePrograms list if present
    const programs = member.activePrograms?.length
      ? member.activePrograms
      : (this.memberSubscriptionsMap.get(member.idMember) || [])
          .map((s: any) => s?.offer?.type)
          .filter(Boolean);

    for (const program of programs) {
      if (this.isSubscriptionValidForDate(member, program, date)) {
        return true;
      }
    }

    return false;
  }
  filterByClass(classType: string): void {
    this.selectedClass = classType;
    this.applyFilters();
  }
  

  /*******************************
   * Display helpers
   ******************************/
  // For display: member considered present if present in ANY of their activities for the session
isSeancePresent(member: MemberWithSubscriptions, seanceIndex: number): boolean {
  if (!member.idMember) return false;
  
  // Check attendance for the selected date first
  const dateKey = this.formatDateKey(this.selectedDate);
  const dateMap = this.attendanceMap.get(dateKey);
  if (dateMap) {
    // If we're filtering by activity type, check only that one
    if (this.selectedClass !== 'all') {
      const activityMap = dateMap.get(this.selectedClass.toUpperCase());
      if (activityMap && activityMap.has(member.idMember)) {
        const attendance = activityMap.get(member.idMember)!;
        if (attendance[seanceIndex]) return true;
      }
    } else {
      // Otherwise, check all the member's activities
      if (member.activePrograms) {
        for (const program of member.activePrograms) {
          const activityMap = dateMap.get(program.toUpperCase());
          if (activityMap && activityMap.has(member.idMember)) {
            const attendance = activityMap.get(member.idMember)!;
            if (attendance[seanceIndex]) return true;
          }
        }
      }
    }
  }
  
  // Also check for historical attendance in ALL previous dates
  // (we only do this if we didn't find attendance on the selected date)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const selectedDate = new Date(this.selectedDate);
  selectedDate.setHours(0, 0, 0, 0);
  
  // Only check history if selected date is today or in the future
  if (selectedDate >= today) {
    // Iterate through ALL dates in our attendance map
    for (const [mapDateKey, dateMap] of this.attendanceMap.entries()) {
      // Skip the selected date (we already checked it)
      if (mapDateKey === dateKey) continue;
      
      // Parse the date from the key
      const dateParts = mapDateKey.split('-').map(Number);
      const mapDate = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
      
      // Only consider previous dates (not future dates)
      if (mapDate < selectedDate) {
        // Now check attendance for this date
        if (this.selectedClass !== 'all') {
          const activityMap = dateMap.get(this.selectedClass.toUpperCase());
          if (activityMap && activityMap.has(member.idMember)) {
            const attendance = activityMap.get(member.idMember)!;
            if (attendance[seanceIndex]) return true;
          }
        } else {
          // Check all activities
          if (member.activePrograms) {
            for (const program of member.activePrograms) {
              const activityMap = dateMap.get(program.toUpperCase());
              if (activityMap && activityMap.has(member.idMember)) {
                const attendance = activityMap.get(member.idMember)!;
                if (attendance[seanceIndex]) return true;
              }
            }
          }
        }
      }
    }
  }
  
  return false;
}

  /**
   * Get the number of sessions for a specific subscription based on its duration
   */
  getSessionsForSubscription(subscription: any): number {
    // Program-specific session counts
    if (subscription.offer?.type) {
      const programType = subscription.offer.type.toLowerCase();
      if (programType === 'karate') return 4;
      if (programType === 'kickboxing') return 6;
      // Add other program-specific counts as needed
    }
    
    // Default to 8 if no duration information is available
    if (!subscription.offer || !subscription.offer.duration) {
      return 8;
    }
    
    // Calculate sessions based on duration
    // This is just an example - adjust according to your business logic
    switch (subscription.offer.duration) {
      case 'DAILY': return 1;
      case 'WEEKLY': return 8;
      case 'MONTHLY': return 30;
      case 'QUARTERLY': return 90;
      case 'SEMIANNUALLY': return 180;
      case 'ANNUALLY': return 365;
      default: return 8;
    }
  }
  /**
   * Get total sessions for a member across all subscriptions
   */
  getTotalSessions(member: MemberWithSubscriptions): number {
    if (!member.idMember) return 0;
    
    const subscriptions = this.memberSubscriptionsMap.get(member.idMember);
    if (!subscriptions || subscriptions.length === 0) return 0;
    
    // Sum up sessions for all active subscriptions
    return subscriptions
      .filter((sub: any) => sub.status === 'ACTIVE')
      .reduce((total, sub: any) => {
        if (!sub.offer || !sub.offer.duration) return total + 8;
        return total + this.getSessionsCountFromDuration(sub.offer.duration);
      }, 0);
  }

  getAttendedSessionsCount(member: MemberWithSubscriptions): number {
    if (!member.idMember) return 0;
    
    let totalAttended = 0;
    
    // Count attendance across all dates and activities
    this.attendanceMap.forEach(dateMap => {
      if (member.activePrograms) {
        member.activePrograms.forEach(program => {
          const activityMap = dateMap.get(program);
          if (activityMap && activityMap.has(member.idMember!)) {
            const attendance = activityMap.get(member.idMember!)!;
            totalAttended += attendance.filter(Boolean).length;
          }
        });
      }
    });
    
    return totalAttended;
  }

  getAttendanceCount(date: Date): number {
    const dateKey = this.formatDateKey(date);
    const dateMap = this.attendanceMap.get(dateKey);
    if (!dateMap) return 0;
    
    let count = 0;
    dateMap.forEach(activityMap => {
      activityMap.forEach(attendance => {
        count += attendance.filter(Boolean).length;
      });
    });
    
    return count;
  }

  getDateAttendanceCount(): number {
    return this.getAttendanceCount(this.selectedDate);
  }

  /*******************************
   * Toggle / Save / Delete
   ******************************/
  toggleAttendance(member: MemberWithSubscriptions, seanceIndex: number): void {
    if (!member.idMember) return;
    
    const dateKey = this.formatDateKey(this.selectedDate);
    const dateMap = this.attendanceMap.get(dateKey);
    if (!dateMap) return;
    
    // Determine which activity type to toggle
    let activityType: string;
    
    if (this.selectedClass !== 'all') {
      // Use the selected class
      activityType = this.selectedClass.toUpperCase();
    } else {
      // If "all" is selected, use the first active program
      activityType = member.activePrograms && member.activePrograms.length > 0 
        ? member.activePrograms[0] 
        : (member.programType?.toString() || 'GENERAL');
    }
    
    // Ensure we have a map for this activity type
    if (!dateMap.has(activityType)) {
      dateMap.set(activityType, new Map<number, boolean[]>());
    }
    
    const activityMap = dateMap.get(activityType)!;
    
    // Ensure we have an attendance array for this member
    if (!activityMap.has(member.idMember)) {
      activityMap.set(member.idMember, Array(8).fill(false));
    }
    
    const attendance = activityMap.get(member.idMember)!;
    
    // Toggle attendance and update backend
    if (attendance[seanceIndex]) {
      // If currently marked as present, delete the attendance record
      this.deleteAttendance(member, seanceIndex, activityType);
    } else {
      // If not present, add a new attendance record
      this.saveAttendance(member, seanceIndex, activityType);
    }
    
    // Update UI immediately
    attendance[seanceIndex] = !attendance[seanceIndex];
  }

  saveAttendance(member: MemberWithSubscriptions, seanceIndex: number, activityType: string): void {
    if (!member.idMember) return;
    
    const formattedDate = `${this.selectedDate.getFullYear()}-${String(this.selectedDate.getMonth() + 1).padStart(2, '0')}-${String(this.selectedDate.getDate()).padStart(2, '0')}`;
    
    const attendanceRecord: AttendanceModel = {
      date: formattedDate,
      activityType: activityType,
      present: true,
      sessionNumber: seanceIndex + 1
    };
    
    this.attendanceService.addAttendance(attendanceRecord, member.idMember).subscribe({
      next: (response) => {
        console.log('Attendance saved:', response);
      },
      error: (err) => {
        console.error('Error saving attendance:', err);
        // Revert UI state in case of error
        const dateKey = this.formatDateKey(this.selectedDate);
        const dateMap = this.attendanceMap.get(dateKey);
        if (dateMap) {
          const activityMap = dateMap.get(activityType);
          if (activityMap && activityMap.has(member.idMember!)) {
            const attendance = activityMap.get(member.idMember!)!;
            attendance[seanceIndex] = false;
          }
        }
      }
    });
  }

  deleteAttendance(member: MemberWithSubscriptions, seanceIndex: number, activityType: string): void {
    if (!member.idMember) return;
    
    const formattedDate = `${this.selectedDate.getFullYear()}-${String(this.selectedDate.getMonth() + 1).padStart(2, '0')}-${String(this.selectedDate.getDate()).padStart(2, '0')}`;
    
    // Find the attendance record to delete
    this.attendanceService.getAllAttendance().subscribe({
      next: (allAttendances) => {
        const attendanceToDelete = allAttendances.find(att => 
          att.date === formattedDate && 
          att.sessionNumber === seanceIndex + 1 && 
          att.activityType.toUpperCase() === activityType.toUpperCase() && 
          att.member?.idMember === member.idMember
        );
        
        if (attendanceToDelete && attendanceToDelete.idAttendance) {
          // Delete the attendance record
          this.attendanceService.deleteAttendance(attendanceToDelete.idAttendance).subscribe({
            next: () => {
              console.log('Attendance deleted successfully');
            },
            error: (err) => {
              console.error('Error deleting attendance:', err);
              // Revert UI state in case of error
              const dateKey = this.formatDateKey(this.selectedDate);
              const dateMap = this.attendanceMap.get(dateKey);
              if (dateMap) {
                const activityMap = dateMap.get(activityType);
                if (activityMap && activityMap.has(member.idMember!)) {
                  const attendance = activityMap.get(member.idMember!)!;
                  attendance[seanceIndex] = true;
                }
              }
            }
          });
        } else {
          console.warn('Could not find attendance record to delete');
        }
      },
      error: (err) => {
        console.error('Error finding attendance record:', err);
      }
    });
  }

  /*******************************
   * Additional UI helpers
   ******************************/
 

  getSubscriptionClass(member: MemberWithSubscriptions): string {
    if (!member.idMember) return 'subscription-expired';
    
    const subscriptions = this.memberSubscriptionsMap.get(member.idMember);
    if (!subscriptions || subscriptions.length === 0) return 'subscription-expired';
    
    // Check if any subscription is active
    const hasActive = subscriptions.some((sub: any) => sub.status === 'ACTIVE');
    if (hasActive) return 'subscription-active';
    
    // Check if any subscription is pending
    const hasPending = subscriptions.some((sub: any) => sub.status === 'PENDING');
    if (hasPending) return 'subscription-pending';
    
    return 'subscription-expired';
  }

  getSubscriptionLabel(member: MemberWithSubscriptions): string {
    if (!member.idMember) return 'No Subscription';
    
    const subscriptions = this.memberSubscriptionsMap.get(member.idMember);
    if (!subscriptions || subscriptions.length === 0) return 'No Subscription';
    
    // Count active subscriptions
    const activeCount = subscriptions.filter((sub: any) => sub.status === 'ACTIVE').length;
    
    if (activeCount > 1) return `${activeCount} Active Subscriptions`;
    if (activeCount === 1) return 'Active Subscription';
    
    // Check for pending subscriptions
    const pendingCount = subscriptions.filter((sub: any) => sub.status === 'PENDING').length;
    if (pendingCount > 0) return 'Pending Payment';
    
    return 'Expired';
  }

  getProgressWidth(member: MemberWithSubscriptions): string {
    const attended = this.getAttendedSessionsCount(member);
    const total = this.getTotalSessions(member);
    
    if (total === 0) return '0%';
    
    const percentage = Math.min(100, Math.round((attended / total) * 100));
    return `${percentage}%`;
  }

  canAttendSeance(member: MemberWithSubscriptions, seanceIndex: number): boolean {
    if (!member.idMember) return false;
    
    const subscriptions = this.memberSubscriptionsMap.get(member.idMember);
    if (!subscriptions || subscriptions.length === 0) return false;
    
    // In "all" view, member can attend if they have any active subscription
    if (this.selectedClass === 'all') {
      return subscriptions.some((sub: any) => sub.status === 'ACTIVE');
    }
    
    // In filtered view, check if they have an active subscription for the selected activity
    return subscriptions.some((sub: any) => {
      const isActive = sub.status === 'ACTIVE';
      const matchesProgram = sub.offer?.type?.toLowerCase() === this.selectedClass.toLowerCase();
      return isActive && matchesProgram;
    });
  }

  // Get icon for program type
  getProgramIcon(programType: string): string {
    switch (programType.toLowerCase()) {
      case 'natation': return 'fa-swimmer';
      case 'courscollectifs': return 'fa-users';
      case 'crossflex': return 'fa-dumbbell';
      case 'karate': return 'fa-fist-raised';
      case 'kickboxing': return 'fa-fist-raised';
      case 'gymnsatique': return 'fa-running';
      case 'musculation': return 'fa-dumbbell';
      default: return 'fa-calendar-check';
    }
  }

  // Check if a member has attended a specific session for a specific program
 isSeancePresentForProgram(member: MemberWithSubscriptions, seanceIndex: number, programType: string): boolean {
  if (!member.idMember) return false;
  
  // Normalize program type to uppercase
  const normalizedProgramType = programType.toUpperCase();
  
  // Check attendance for the selected date first
  const dateKey = this.formatDateKey(this.selectedDate);
  const dateMap = this.attendanceMap.get(dateKey);
  if (dateMap) {
    const activityMap = dateMap.get(normalizedProgramType);
    if (activityMap && activityMap.has(member.idMember)) {
      const attendance = activityMap.get(member.idMember)!;
      if (attendance[seanceIndex]) return true;
    }
  }
  
  // Also check for historical attendance in ALL previous dates
  // (we only do this if we didn't find attendance on the selected date)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const selectedDate = new Date(this.selectedDate);
  selectedDate.setHours(0, 0, 0, 0);
  
  // Only check history if selected date is today or in the future
  if (selectedDate >= today) {
    // Iterate through ALL dates in our attendance map
    for (const [mapDateKey, dateMap] of this.attendanceMap.entries()) {
      // Skip the selected date (we already checked it)
      if (mapDateKey === dateKey) continue;
      
      // Parse the date from the key
      const dateParts = mapDateKey.split('-').map(Number);
      const mapDate = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
      
      // Only consider previous dates (not future dates)
      if (mapDate < selectedDate) {
        const activityMap = dateMap.get(normalizedProgramType);
        if (activityMap && activityMap.has(member.idMember)) {
          const attendance = activityMap.get(member.idMember)!;
          if (attendance[seanceIndex]) return true;
        }
      }
    }
  }
  
  return false;
}

  // Check if a member can attend a specific session for a specific program
  canAttendSeanceForProgram(member: MemberWithSubscriptions, seanceIndex: number, programType: string): boolean {
    if (!member.idMember) return false;
    
    const subscriptions = this.memberSubscriptionsMap.get(member.idMember);
    if (!subscriptions || subscriptions.length === 0) return false;
    
    // Check for an active subscription for this program
    return subscriptions.some((sub: any) => {
      const isActive = sub.status === 'ACTIVE';
      const matchesProgram = sub.offer?.type?.toUpperCase() === programType.toUpperCase();
      return isActive && matchesProgram;
    });
  }


  // Toggle attendance for a specific program
  toggleAttendanceForProgram(member: MemberWithSubscriptions, seanceIndex: number, programType: string): void {
    if (!member.idMember) return;
    
    const dateKey = this.formatDateKey(this.selectedDate);
    const dateMap = this.attendanceMap.get(dateKey);
    if (!dateMap) return;
    
    // Ensure we have a map for this activity type
    if (!dateMap.has(programType)) {
      dateMap.set(programType, new Map<number, boolean[]>());
    }
    
    const activityMap = dateMap.get(programType)!;
    
    // Ensure we have an attendance array for this member
    if (!activityMap.has(member.idMember)) {
      activityMap.set(member.idMember, Array(8).fill(false));
    }
    
    const attendance = activityMap.get(member.idMember)!;
    
    // Toggle attendance and update backend
    if (attendance[seanceIndex]) {
      // If currently marked as present, delete the attendance record
      this.deleteAttendance(member, seanceIndex, programType);
    } else {
      // If not present, add a new attendance record
      this.saveAttendance(member, seanceIndex, programType);
    }
    
    // Update UI immediately
    attendance[seanceIndex] = !attendance[seanceIndex];
  }

  /**
   * Get session displays for each subscription
   */
  getSessionsDisplay(member: MemberWithSubscriptions, programType: string): number[] {
    if (!member.idMember) return Array(8).fill(0);
    
    const subscriptions = this.memberSubscriptionsMap.get(member.idMember);
    if (!subscriptions || subscriptions.length === 0) return Array(8).fill(0);
    
    // Find subscription for this program type
    const subscription = subscriptions.find((sub: any) => 
      sub.status === 'ACTIVE' && 
      sub.offer?.type?.toUpperCase() === programType.toUpperCase()
    );
    
    // Return default if no subscription found
    if (!subscription || !subscription.offer) return Array(8).fill(0);
    
    // Get session count from subscription duration
    const sessionCount = this.getSessionsCountFromDuration(subscription.offer.duration);
    
    // Create array with available sessions
    const sessionArray = Array(8).fill(0);
    for (let i = 0; i < Math.min(8, sessionCount); i++) {
      sessionArray[i] = 1;
    }
    
    return sessionArray;
  }

  /**
   * Get the number of sessions based on the Duration enum
   */
  getSessionsCountFromDuration(duration: Duration): number {
    switch (duration) {
      case Duration.FOUR_SESSIONS:
        return 4;
      case Duration.SIX_SESSIONS:
        return 6;
      case Duration.EIGHT_SESSIONS:
        return 8;
      case Duration.ONE_MONTH:
      case Duration.THREE_MONTHS:
      case Duration.SIX_MONTHS:
      case Duration.ONE_YEAR:
        return 8; // Default to 8 sessions for time-based subscriptions
      default:
        return 8; // Default
    }
  }

  // Add these new methods to check subscription validity and access historical data

  /**
   * Check if subscription is valid for the selected date
   */
  isSubscriptionValidForDate(member: MemberWithSubscriptions, programType: string, date: Date): boolean {
    if (!member.idMember) return false;
    
    const subscriptions = this.memberSubscriptionsMap.get(member.idMember);
    if (!subscriptions || subscriptions.length === 0) return false;
    
    // Format date for comparison
    const formattedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const selectedDate = new Date(formattedDate);
    
    // Find subscription for this program type
    return subscriptions.some((sub: any) => {
      // Check if subscription type matches
      if (sub.offer?.type?.toUpperCase() !== programType.toUpperCase()) return false;
      
      // Check date validity
      const startDateStr = sub.startDate;
      let endDateStr = sub.endDate;
      
      // If no end date but has a start date and duration, calculate end date
      if (!endDateStr && startDateStr && sub.offer?.duration) {
        const startDate = new Date(startDateStr);
        const endDate = new Date(startDate);
        
        switch (sub.offer.duration) {
          case Duration.ONE_MONTH:
            endDate.setMonth(endDate.getMonth() + 1);
            break;
          case Duration.THREE_MONTHS:
            endDate.setMonth(endDate.getMonth() + 3);
            break;
          case Duration.SIX_MONTHS:
            endDate.setMonth(endDate.getMonth() + 6);
            break;
          case Duration.ONE_YEAR:
            endDate.setFullYear(endDate.getFullYear() + 1);
            break;
          // For session-based subscriptions, use a generous timeframe (e.g., 3 months)
          default:
            endDate.setMonth(endDate.getMonth() + 3);
        }
        
        endDateStr = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;
      }
      
      // Compare dates
      const validStart = !startDateStr || new Date(startDateStr) <= selectedDate;
      const validEnd = !endDateStr || new Date(endDateStr) >= selectedDate;
      
      return validStart && validEnd;
    });
  }

  /**
   * Toggle showing historical data
   */
  toggleHistoricalData(): void {
    this.showHistoricalData = !this.showHistoricalData;
    this.applyFilters(); 
  }

  /**
   * Check if a session was available for historical tracking
   */
  wasSessionAvailable(member: MemberWithSubscriptions, programType: string, date: Date): boolean {
    // For historical dates, check if subscription was active on that date
    return this.isSubscriptionValidForDate(member, programType, date);
  }
}
