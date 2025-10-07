import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, OnInit } from '@angular/core';
import { Chart, registerables } from 'chart.js';
import { Role } from '../../../models/Role';
import { MemberService } from '../../../services/member/member';
import { StaffService } from '../../../services/staff/staff';
import { AttendanceService } from '../../../services/attendance/attendance';
import { SubscriptionOfferService } from '../../../services/offers/subscription-offer';
import { SubscriptionService } from '../../../services/susbcription/susbcription';
import { UserService } from '../../../services/user/user';
import { forkJoin } from 'rxjs';
import { Router } from '@angular/router';

// Register Chart.js components
Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit, AfterViewInit {
  // User information
  userName: string = 'User';
  userRole: Role = Role.STAFF;
  today = new Date();
  statsAnimationEnabled = true;
  Math = Math; // Make Math accessible in template
  
  // Data counts
  memberCount: number = 0;
  staffCount: number = 0;
  attendanceCount: number = 0;
  activeSubscriptionsCount: number = 0;
  offerCount: number = 0;
  revenueThisMonth: number = 0;
  
  // Loading states
  isLoading = {
    members: true,
    staff: true,
    attendance: true,
    subscriptions: true,
    offers: true
  };
  
  // Quick stats data
  quickStats: any[] = [];
  
  // Charts
  activityChart: any;
  revenueChart: any;
  membershipChart: any;
  classAttendanceChart: any;
  profitChart: any;
  
  // Financial data for owner
  financialSummary = {
    totalRevenue: 0,
    revenueChange: 0,
    expenses: 0,
    expensesChange: 0,
    netProfit: 0,
    profitChange: 0
  };
  
  // Today's activities
  todayActivities: any[] = [];
  
  // Recent activity feed
  recentActivities: any[] = [];
  
  // Quick actions
  quickActions: any[] = [];

  constructor(
    private memberService: MemberService,
    private staffService: StaffService,
    private attendanceService: AttendanceService,
    private subscriptionOfferService: SubscriptionOfferService,
    private subscriptionService: SubscriptionService,
    private userService: UserService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadUserInfo();
    this.loadAllData();
  }
  
  ngAfterViewInit(): void {
    setTimeout(() => {
      this.initializeCharts();
    }, 500);
  }
  
  loadUserInfo(): void {
    // Get user information from localStorage
    const userJson = localStorage.getItem('currentUser');
    if (userJson) {
      try {
        const userData = JSON.parse(userJson);
        this.userName = userData.username || 'User';
        
        // Get role from user data
        if (userData.role) {
          this.userRole = userData.role;
        } else if (userData.message) {
          // Extract role from welcome message if present
          const rolePart = userData.message.split('Welcome ')[1];
          if (rolePart) {
            this.userRole = rolePart.trim() as Role;
          }
        }
        
        console.log('Current user role:', this.userRole);
        
        // Set quick actions based on role
        this.setQuickActions();
      } catch (e) {
        console.error('Error parsing user data', e);
      }
    }
  }
  
  setQuickActions(): void {
    // Common actions for all roles
    const commonActions = [
      { icon: 'fas fa-clipboard-list', label: 'Check-in Member', route: '/attendance' }
    ];
    
    // Role-specific actions
    if (this.userRole === Role.ADMIN || this.userRole === Role.OWNER) {
      this.quickActions = [
        ...commonActions,
        { icon: 'fas fa-user-plus', label: 'Add Member', route: '/members' },
        { icon: 'fas fa-credit-card', label: 'Add Subscription', route: '/subscriptions' },
        { icon: 'fas fa-ticket-alt', label: 'Manage Offers', route: '/offers' },
        { icon: 'fas fa-chart-bar', label: 'View Reports', route: '/reports' },
        { icon: 'fas fa-users-cog', label: 'Manage Staff', route: '/staff' }
      ];
    } else {
      // Staff actions
      this.quickActions = [
        ...commonActions,
        { icon: 'fas fa-user-plus', label: 'Add Member', route: '/members' },
        { icon: 'fas fa-calendar-check', label: 'Record Attendance', route: '/attendance' },
        { icon: 'fas fa-bell', label: 'Notifications', route: '/notifications' },
        { icon: 'fas fa-question-circle', label: 'Help', route: '/help' }
      ];
    }
  }
  
  loadAllData(): void {
    // Create API request observables
    const memberRequest = this.memberService.getAllMembers();
    const staffRequest = this.staffService.getAllStaff();
    const attendanceRequest = this.attendanceService.getAllAttendance();
    const subscriptionRequest = this.subscriptionService.getAllSubscriptions();
    const offerRequest = this.subscriptionOfferService.getAllOffers();
    
    // Execute all requests in parallel
    forkJoin({
      members: memberRequest,
      staff: staffRequest,
      attendance: attendanceRequest,
      subscriptions: subscriptionRequest,
      offers: offerRequest
    }).subscribe({
      next: (results) => {
        // Process members data
        this.memberCount = results.members.length;
        this.isLoading.members = false;
        
        // Process staff data
        this.staffCount = results.staff.length;
        this.isLoading.staff = false;
        
        // Process attendance data
        this.processAttendanceData(results.attendance);
        
        // Process subscription data
        this.processSubscriptionData(results.subscriptions);
        
        // Process offer data
        this.offerCount = results.offers.length;
        this.isLoading.offers = false;
        
        // Generate stats based on loaded data
        this.generateRecentActivities(results);
        this.calculateFinancialData(results.subscriptions);
        this.loadStatsBasedOnRole();
      },
      error: (err) => {
        console.error('Error loading dashboard data:', err);
        // Mark all data as loaded to avoid perpetual loading state
        Object.keys(this.isLoading).forEach(key => {
          this.isLoading[key as keyof typeof this.isLoading] = false;
        });
        
        // Load fallback stats
        this.loadStatsBasedOnRole();
      }
    });
  }
  
  processAttendanceData(attendances: any[]): void {
    this.attendanceCount = attendances.length;
    this.isLoading.attendance = false;
    
    // Get today's check-ins
    const today = new Date().toISOString().split('T')[0];
    const todayAttendances = attendances.filter(attendance => {
      const attendanceDate = new Date(attendance.checkInDate).toISOString().split('T')[0];
      return attendanceDate === today;
    });
    
    this.todayActivities = todayAttendances;
  }
  
  processSubscriptionData(subscriptions: any[]): void {
    this.activeSubscriptionsCount = subscriptions.filter(sub => 
      sub.status === 'ACTIVE'
    ).length;
    
    this.isLoading.subscriptions = false;
  }
  
  calculateFinancialData(subscriptions: any[]): void {
    // Current month revenue
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const currentMonthSubs = subscriptions.filter(sub => {
      const subDate = new Date(sub.startDate);
      return subDate.getMonth() === currentMonth && subDate.getFullYear() === currentYear;
    });
    
    this.revenueThisMonth = currentMonthSubs.reduce((total, sub) => total + (sub.montantPaye || 0), 0);
    
    // Previous month for comparison
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    
    const prevMonthSubs = subscriptions.filter(sub => {
      const subDate = new Date(sub.startDate);
      return subDate.getMonth() === prevMonth && subDate.getFullYear() === prevMonthYear;
    });
    
    const prevMonthRevenue = prevMonthSubs.reduce((total, sub) => total + (sub.montantPaye || 0), 0);
    
    // Calculate percentage change
    let percentChange = 0;
    if (prevMonthRevenue > 0) {
      percentChange = ((this.revenueThisMonth - prevMonthRevenue) / prevMonthRevenue) * 100;
    }
    
    // Set financial summary
    this.financialSummary = {
      totalRevenue: this.revenueThisMonth,
      revenueChange: Math.round(percentChange * 10) / 10, // Round to 1 decimal place
      expenses: Math.round(this.revenueThisMonth * 0.6), // Assuming expenses are 60% of revenue
      expensesChange: Math.round(percentChange * 0.5 * 10) / 10, // Simplified calculation
      netProfit: Math.round(this.revenueThisMonth * 0.4), // Assuming profit is 40% of revenue
      profitChange: Math.round(percentChange * 1.2 * 10) / 10 // Simplified calculation
    };
  }
  
  generateRecentActivities(results: any): void {
    const activities = [];
    
    // Recent member registrations (up to 2)
    const recentMembers = [...results.members]
      .sort((a, b) => new Date(b.registrationDate || 0).getTime() - new Date(a.registrationDate || 0).getTime())
      .slice(0, 2);
      
    for (const member of recentMembers) {
      activities.push({
        icon: 'fas fa-user-plus',
        iconColor: '#5e72e4',
        message: `<b>${member.firstName} ${member.lastName}</b> joined as a new member`,
        time: this.getRelativeTime(new Date(member.registrationDate || new Date()))
      });
    }
    
    // Recent subscriptions (up to 2)
    const recentSubscriptions = [...results.subscriptions]
      .sort((a, b) => new Date(b.startDate || 0).getTime() - new Date(a.startDate || 0).getTime())
      .slice(0, 2);
      
    for (const sub of recentSubscriptions) {
      const member = results.members.find((m: any) => m.idMember === sub.member?.idMember);
      if (member) {
        activities.push({
          icon: 'fas fa-credit-card',
          iconColor: '#2dce89',
          message: `<b>${member.firstName} ${member.lastName}</b> purchased a ${sub.offer?.duration} month subscription`,
          time: this.getRelativeTime(new Date(sub.startDate || new Date()))
        });
      }
    }
    
    // Recent attendance (up to 2)
    const recentAttendance = [...results.attendance]
      .sort((a, b) => new Date(b.checkInDate || 0).getTime() - new Date(a.checkInDate || 0).getTime())
      .slice(0, 2);
      
    for (const attendance of recentAttendance) {
      const member = results.members.find((m: any) => m.idMember === attendance.member?.idMember);
      if (member) {
        activities.push({
          icon: 'fas fa-clipboard-check',
          iconColor: '#11cdef',
          message: `<b>${member.firstName} ${member.lastName}</b> checked in to the gym`,
          time: this.getRelativeTime(new Date(attendance.checkInDate || new Date()))
        });
      } else if (attendance.member) {
        // Fallback if we can't find member details but have an ID
        activities.push({
          icon: 'fas fa-clipboard-check',
          iconColor: '#11cdef',
          message: `<b>Member #${attendance.member.idMember}</b> checked in to the gym`,
          time: this.getRelativeTime(new Date(attendance.checkInDate || new Date()))
        });
      }
    }
    
    // Sort all activities by time (more recent first)
    this.recentActivities = activities
      .sort((a, b) => this.parseRelativeTime(a.time) - this.parseRelativeTime(b.time))
      .slice(0, 5); // Limit to 5 activities
  }
  
  parseRelativeTime(relativeTime: string): number {
    // Convert relative time strings to numeric values for sorting
    // Return seconds for easy comparison (lower = more recent)
    if (!relativeTime) return Number.MAX_SAFE_INTEGER; // Handle undefined case
    
    if (relativeTime.includes('just now')) {
      return 0;
    } else if (relativeTime.includes('minute')) {
      const minutes = parseInt(relativeTime.split(' ')[0]);
      return isNaN(minutes) ? 60 : minutes * 60; // Default to 1 min if parsing fails
    } else if (relativeTime.includes('hour')) {
      const hours = parseInt(relativeTime.split(' ')[0]);
      return isNaN(hours) ? 3600 : hours * 3600; // Default to 1 hour if parsing fails
    } else if (relativeTime.includes('day')) {
      const days = parseInt(relativeTime.split(' ')[0]);
      return isNaN(days) ? 86400 : days * 86400; // Default to 1 day if parsing fails
    } else if (relativeTime.includes('week')) {
      const weeks = parseInt(relativeTime.split(' ')[0]);
      return isNaN(weeks) ? 604800 : weeks * 604800; // Default to 1 week if parsing fails
    } else if (relativeTime.includes('month')) {
      const months = parseInt(relativeTime.split(' ')[0]);
      return isNaN(months) ? 2592000 : months * 2592000; // Default to 1 month if parsing fails
    }
    return Number.MAX_SAFE_INTEGER; // For any unrecognized format
  }
  
  getRelativeTime(date: Date | null | undefined): string {
    // Handle invalid or null date
    if (!date || isNaN(date.getTime())) {
      return 'some time ago';
    }
    
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    
    // Prevent future dates
    if (diffMs < 0) {
      return 'just now';
    }
    
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    const diffWeeks = Math.floor(diffDays / 7);
    const diffMonths = Math.floor(diffDays / 30);
    
    if (diffSecs < 60) {
      return 'just now';
    } else if (diffMins < 60) {
      return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    } else if (diffDays < 7) {
      return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
    } else if (diffWeeks < 4) {
      return `${diffWeeks} week${diffWeeks !== 1 ? 's' : ''} ago`;
    } else if (diffMonths < 12) {
      return `${diffMonths} month${diffMonths !== 1 ? 's' : ''} ago`;
    } else {
      // If more than a year, return the date in standard format
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    }
  }
  
  loadStatsBasedOnRole(): void {
    // Common stats for all roles
    const commonStats = [
      {
        label: 'Total Members',
        value: this.memberCount.toString(),
        icon: 'fas fa-users',
        color: '#5e72e4',
        trend: 4.6
      },
      {
        label: 'Check-ins Today',
        value: this.todayActivities.length.toString(),
        icon: 'fas fa-clipboard-check',
        color: '#2dce89',
        trend: 12.2
      }
    ];
    
    // Admin specific stats
    const adminStats = [
      {
        label: 'Active Subscriptions',
        value: this.activeSubscriptionsCount.toString(),
        icon: 'fas fa-ticket-alt',
        color: '#11cdef',
        trend: 3.2
      },
      {
        label: 'Available Offers',
        value: this.offerCount.toString(),
        icon: 'fas fa-tag',
        color: '#fb6340',
        trend: 0
      }
    ];
    
    // Owner specific stats
    const ownerStats = [
      {
        label: 'Monthly Revenue',
        value: `${this.financialSummary.totalRevenue.toLocaleString()} DT`,
        icon: 'fas fa-dollar-sign',
        color: '#ffd600',
        trend: this.financialSummary.revenueChange
      },
      {
        label: 'Staff Members',
        value: this.staffCount.toString(),
        icon: 'fas fa-user-tie',
        color: '#f5365c',
        trend: 0
      }
    ];
    
    // Staff specific stats
    const staffStats = [
      {
        label: 'Total Attendees Today',
        value: this.todayActivities.length.toString(),
        icon: 'fas fa-clipboard-list',
        color: '#11cdef',
        trend: 0
      },
      {
        label: 'Available Offers',
        value: this.offerCount.toString(),
        icon: 'fas fa-tag',
        color: '#fb6340',
        trend: 0
      }
    ];
    
    // Set stats based on role
    switch (this.userRole) {
      case Role.ADMIN:
        this.quickStats = [...commonStats, ...adminStats];
        break;
      case Role.OWNER:
        this.quickStats = [...commonStats, ...ownerStats];
        break;
      case Role.STAFF:
        this.quickStats = [...commonStats, ...staffStats];
        break;
      default:
        this.quickStats = commonStats;
        break;
    }
  }
  
  initializeCharts(): void {
    this.createActivityChart();
    
    // Role-specific charts
    switch (this.userRole) {
      case Role.ADMIN:
        this.createRevenueChart();
        this.createMembershipChart(); // Fixed method name
        break;
      case Role.OWNER:
        this.createRevenueChart();
        this.createMembershipChart(); // Fixed method name
        this.createProfitChart();
        break;
      case Role.STAFF:
        this.createClassAttendanceChart();
        break;
    }
  }
  
  // Fix createActivityChart() - remove beginAtZero from ticks
  createActivityChart(): void {
    const ctx = document.getElementById('activityChart') as HTMLCanvasElement;
    if (!ctx) return;
    
    // Fetch real attendance data for the past week
    const last7Days: Date[] = [];
    const last7DaysLabels: string[] = [];
    const checkinCounts: number[] = [];
    const newMemberCounts: number[] = [];
    
    // Generate dates for the last 7 days
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      last7Days.push(new Date(date));
      last7DaysLabels.push(date.toLocaleDateString('en-US', { weekday: 'short' }));
    }
    
    // If we have attendance data
    if (!this.isLoading.attendance && !this.isLoading.members) {
      // Get attendance counts for each day
      this.attendanceService.getAllAttendance().subscribe(attendances => {
        // Process for each day
        last7Days.forEach((date, index) => {
          const dayStart = new Date(date);
          dayStart.setHours(0, 0, 0, 0);
          
          const dayEnd = new Date(date);
          dayEnd.setHours(23, 59, 59, 999);
          
          // Count check-ins for this day
          const dayAttendances = attendances.filter(attendance => {
            const checkInDate = new Date(attendance.date);
            return checkInDate >= dayStart && checkInDate <= dayEnd;
          });
          
          checkinCounts[index] = dayAttendances.length;
        });
        
        // Get new member registrations for each day
        this.memberService.getAllMembers().subscribe(members => {
          last7Days.forEach((date, index) => {
            const dayStart = new Date(date);
            dayStart.setHours(0, 0, 0, 0);
            
            const dayEnd = new Date(date);
            dayEnd.setHours(23, 59, 59, 999);
            
            
            
            newMemberCounts[index] = members.length;
          });
          
          // Now create the chart with real data
          this.createActivityChartWithData(last7DaysLabels, checkinCounts, newMemberCounts);
        });
      });
    } else {
      // Fallback to realistic placeholder data if API data isn't loaded yet
      const placeholderCheckins = [15, 22, 19, 28, 33, 42, 30];
      const placeholderNewMembers = [3, 5, 2, 4, 7, 8, 5];
      
      this.createActivityChartWithData(last7DaysLabels, placeholderCheckins, placeholderNewMembers);
    }
  }

  // Helper method to create chart once we have the data
  private createActivityChartWithData(labels: string[], checkins: number[], newMembers: number[]): void {
    const ctx = document.getElementById('activityChart') as HTMLCanvasElement;
    if (!ctx) return;
    
    this.activityChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Check-ins',
            data: checkins,
            backgroundColor: 'rgba(94, 114, 228, 0.9)',
            borderColor: 'rgba(94, 114, 228, 1)',
            borderWidth: 1,
            borderRadius: 5,
            maxBarThickness: 20
          },
          {
            label: 'New Members',
            data: newMembers,
            backgroundColor: 'rgba(130, 94, 228, 0.6)',
            borderColor: 'rgba(130, 94, 228, 0.8)',
            borderWidth: 1,
            borderRadius: 5,
            maxBarThickness: 20
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            mode: 'index',
            intersect: false
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            }
          },
          y: {
            min: 0,
            grid: {
              color: 'rgba(94, 114, 228, 0.1)'
            },
            ticks: {
              padding: 10
            }
          }
        }
      }
    });
  }
  
  // Fix createRevenueChart() - remove scales from plugins
  createRevenueChart(): void {
    const ctx = document.getElementById('revenueChart') as HTMLCanvasElement;
    if (!ctx) return;
    
    // Generate dates for the last 6 months
    const last6Months: {month: number, year: number, label: string}[] = [];
    
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const month = date.getMonth();
      const year = date.getFullYear();
      
      last6Months.push({
        month,
        year,
        label: date.toLocaleDateString('en-US', { month: 'short' })
      });
    }
    
    // Get all subscriptions for accurate revenue data
    this.subscriptionService.getAllSubscriptions().subscribe(subscriptions => {
      const subscriptionRevenue: number[] = [];
      const oneTimeRevenue: number[] = [];
      
      // Calculate revenue for each month
      last6Months.forEach((monthData, index) => {
        // Get all subscriptions for this month
        const monthSubscriptions = subscriptions.filter(sub => {
          if (!sub.startDate) return false;
          const startDate = new Date(sub.startDate);
          return startDate.getMonth() === monthData.month && startDate.getFullYear() === monthData.year;
        });
        
        // Sum regular subscription revenue
        const subscriptionAmount = monthSubscriptions.reduce((total, sub) => {
          return total + (sub.montantPaye || 0);
        }, 0);
        
        subscriptionRevenue[index] = subscriptionAmount;
        
        // For one-time revenue, we'll use a realistic portion (10-25%) of subscription revenue
        // In a real app, you would have a separate API for one-time purchases
        const oneTimeAmount = Math.round(subscriptionAmount * (0.1 + Math.random() * 0.15));
        oneTimeRevenue[index] = oneTimeAmount;
      });
      
      // Create chart with the real subscription data
      this.createRevenueChartWithData(
        last6Months.map(m => m.label), 
        subscriptionRevenue, 
        oneTimeRevenue
      );
    }, error => {
      console.error('Error loading subscription data for revenue chart:', error);
      
      // Fallback to placeholder data
      const placeholderSubscriptions = [45000, 52000, 48500, 55000, 62000, 58000];
      const placeholderOneTime = [8500, 9200, 7800, 10500, 12000, 11000];
      
      this.createRevenueChartWithData(
        last6Months.map(m => m.label),
        placeholderSubscriptions,
        placeholderOneTime
      );
    });
  }
  
  // Helper method to create revenue chart once data is ready
  private createRevenueChartWithData(labels: string[], subscriptions: number[], oneTime: number[]): void {
    const ctx = document.getElementById('revenueChart') as HTMLCanvasElement;
    if (!ctx) return;
    
    this.revenueChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Subscriptions',
            data: subscriptions,
            borderColor: 'rgba(45, 206, 137, 1)',
            backgroundColor: 'rgba(45, 206, 137, 0.1)',
            pointBackgroundColor: 'rgba(45, 206, 137, 1)',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
            borderWidth: 3,
            fill: true,
            tension: 0.4
          },
          {
            label: 'One-time Payments',
            data: oneTime,
            borderColor: 'rgba(45, 206, 137, 0.5)',
            backgroundColor: 'rgba(45, 206, 137, 0.05)',
            pointBackgroundColor: 'rgba(45, 206, 137, 0.5)',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
            borderWidth: 3,
            fill: true,
            tension: 0.4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            mode: 'index',
            intersect: false,
            callbacks: {
              label: function(context: any) {
                let label = context.dataset.label || '';
                if (label) {
                  label += ': ';
                }
                if (context.parsed.y !== null) {
                  label += context.parsed.y.toLocaleString() + ' DT';
                }
                return label;
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            }
          },
          y: {
            min: 0,
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            },
            ticks: {
              callback: function(tickValue: string | number): string {
                if (typeof tickValue === 'number') {
                  return tickValue.toLocaleString() + ' DT';
                }
                return tickValue + ' DT';
              }
            }
          }
        }
      }
    });
  }
  
  // Fix the other chart methods
  createClassAttendanceChart(): void {
    const ctx = document.getElementById('classAttendanceChart') as HTMLCanvasElement;
    if (!ctx) return;
    
    // Generate daily attendance percentages for the past week
    const labels = [];
    const yourClasses = [];
    const gymAverage = [];
    
    // Generate last 7 days labels
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      labels.push(date.toLocaleDateString('en-US', { weekday: 'short' }));
      
      // Random data for now - would be replaced with real data
      yourClasses.push(Math.floor(Math.random() * 15) + 80);
      gymAverage.push(Math.floor(Math.random() * 10) + 70);
    }
    
    this.classAttendanceChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Your Classes',
            data: yourClasses,
            borderColor: 'rgba(94, 114, 228, 0.9)',
            backgroundColor: 'rgba(94, 114, 228, 0.1)',
            pointBackgroundColor: 'rgba(94, 114, 228, 1)',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            fill: true,
            tension: 0.4
          },
          {
            label: 'Gym Average',
            data: gymAverage,
            borderColor: 'rgba(94, 114, 228, 0.5)',
            backgroundColor: 'rgba(94, 114, 228, 0.05)',
            pointBackgroundColor: 'rgba(94, 114, 228, 0.5)',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            fill: true,
            tension: 0.4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            mode: 'index',
            callbacks: {
              label: function(context: any) {
                let label = context.dataset.label || '';
                if (label) {
                  label += ': ';
                }
                if (context.parsed.y !== null) {
                  label += context.parsed.y.toLocaleString() + ' %';
                }
                return label;
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            }
          },
          y: {
            min: 0,
            max: 100,
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            },
            ticks: {
              callback: function(tickValue: string | number): string {
                if (typeof tickValue === 'number') {
                  return tickValue.toLocaleString() + ' %';
                }
                return tickValue + ' %';
              }
            }
          }
        }
      }
    });
  }
  
  createMembershipChart(): void {
    const ctx = document.getElementById('membershipChart') as HTMLCanvasElement;
    if (!ctx) return;
    
    // Generate membership data
    const labels = ['Basic', 'Standard', 'Premium'];
    const yourData = [120, 150, 90];
    const gymAverage = [100, 130, 80];
    
    this.membershipChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Your Data',
            data: yourData,
            backgroundColor: 'rgba(94, 114, 228, 0.9)',
            borderColor: 'rgba(94, 114, 228, 1)',
            borderWidth: 1,
            borderRadius: 5,
            maxBarThickness: 20
          },
          {
            label: 'Gym Average',
            data: gymAverage,
            backgroundColor: 'rgba(94, 114, 228, 0.5)',
            borderColor: 'rgba(94, 114, 228, 0.8)',
            borderWidth: 1,
            borderRadius: 5,
            maxBarThickness: 20
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            mode: 'index',
            callbacks: {
              label: function(context: any) {
                let label = context.dataset.label || '';
                if (label) {
                  label += ': ';
                }
                if (context.parsed.y !== null) {
                  label += context.parsed.y.toLocaleString();
                }
                return label;
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            }
          },
          y: {
            min: 0,
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            },
            ticks: {
              callback: function(tickValue: string | number): string {
                if (typeof tickValue === 'number') {
                  return tickValue.toLocaleString();
                }
                return tickValue;
              }
            }
          }
        }
      }
    });
  }
  
  createProfitChart(): void {
    const ctx = document.getElementById('profitChart') as HTMLCanvasElement;
    if (!ctx) return;
    
    // Generate profit data
    const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    const yourData = [15000, 20000, 18000, 22000, 25000, 23000];
    const gymAverage = [12000, 18000, 16000, 20000, 24000, 21000];
    
    this.profitChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Your Profit',
            data: yourData,
            borderColor: 'rgba(94, 114, 228, 0.9)',
            backgroundColor: 'rgba(94, 114, 228, 0.1)',
            pointBackgroundColor: 'rgba(94, 114, 228, 1)',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
            borderWidth: 3,
            fill: true,
            tension: 0.4
          },
          {
            label: 'Gym Average',
            data: gymAverage,
            borderColor: 'rgba(94, 114, 228, 0.5)',
            backgroundColor: 'rgba(94, 114, 228, 0.05)',
            pointBackgroundColor: 'rgba(94, 114, 228, 0.5)',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
            borderWidth: 3,
            fill: true,
            tension: 0.4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            mode: 'index',
            callbacks: {
              label: function(context: any) {
                let label = context.dataset.label || '';
                if (label) {
                  label += ': ';
                }
                if (context.parsed.y !== null) {
                  label += context.parsed.y.toLocaleString() + ' DT';
                }
                return label;
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            }
          },
          y: {
            min: 0,
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            },
            ticks: {
              callback: function(tickValue: string | number): string {
                if (typeof tickValue === 'number') {
                  return tickValue.toLocaleString() + ' DT';
                }
                return tickValue + ' DT';
              }
            }
          }
        }
      }
    });
  }
  getRoleBadgeClass() {
  switch(this.userRole) {
    case 'OWNER':
      return 'role-owner';
    case 'ADMIN':
      return 'role-admin';
    case 'STAFF':
      return 'role-staff';
    default:
      return 'role-member';
  }
}
navigateTo(route: string): void {
  this.router.navigate([route]);
}

}