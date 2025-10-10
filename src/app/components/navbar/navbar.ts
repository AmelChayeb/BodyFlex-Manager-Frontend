import { Component, ElementRef, OnInit, HostListener } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { NgbCollapseModule } from '@ng-bootstrap/ng-bootstrap';
import { SubscriptionService } from '../../services/susbcription/susbcription';
import { MemberService } from '../../services/member/member';
import { Subscription } from '../../models/Subscription';
import { Status } from '../../models/Status';
import { interval } from 'rxjs';
import { filter } from 'rxjs/operators';

// Define ROUTES here if it doesn't exist in sidebar component
const ROUTES = [
  { path: '/dashboard', title: 'Dashboard' },
  { path: '/members', title: 'Members' },
  { path: '/subscriptions', title: 'Subscriptions' },
  { path: '/attendance', title: 'Attendance' },
  { path: '/staff', title: 'Staff' },
  { path: '/users', title: 'Users' }
];

// Define notification interface
interface SubscriptionNotification {
  id: number;
  memberId: number;
  memberName: string;
  type: 'expiring' | 'expired';
  date: string;
  daysRemaining?: number;
  read: boolean;
}

@Component({
  selector: 'app-navbar',standalone: true,
  imports: [CommonModule, RouterModule, NgbCollapseModule],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css'
})
export class Navbar implements OnInit {
  public focus: boolean = false;
  public notificationsOpen: boolean = false;
  public userMenuOpen: boolean = false;
  public listTitles!: any[];
  public location: Location;
  
  // Notification properties
  public subscriptionNotifications: SubscriptionNotification[] = [];
  public unreadCount: number = 0;
  
  // Toast notification properties
  public showToasts: boolean = false;
  public toastNotifications: SubscriptionNotification[] = [];
  public maxToasts: number = 3;
  public toastTimeouts: {[id: number]: any} = {};
  
  // Track notification IDs that have been shown as toasts in this session
  private shownNotificationIds: Set<number> = new Set();
  private firstLoadComplete: boolean = false;
  
  constructor(
    location: Location, 
    private element: ElementRef, 
    private router: Router,
    private subscriptionService: SubscriptionService,
    private memberService: MemberService
  ) {
    this.location = location;
  }

  ngOnInit() {
    this.listTitles = ROUTES.filter(listTitle => listTitle);
    
    // Load notifications initially
    this.loadSubscriptionNotifications();
    
    // Check for new notifications every 5 minutes
    interval(300000).subscribe(() => {
      this.loadSubscriptionNotifications(true);
    });
    
    // Listen for navigation events to avoid showing toasts on every page change
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      // Only allow toast notification to show again after a full page reload
      if (!this.firstLoadComplete) {
        this.firstLoadComplete = true;
      }
    });
  }
  
  // Load subscription notifications
  loadSubscriptionNotifications(checkForNew: boolean = false) {
    this.subscriptionService.getAllSubscriptions().subscribe({
      next: (subscriptions) => {
        const previousCount = this.unreadCount;
        const previousIds = new Set(this.subscriptionNotifications.map(n => n.id));
        const notifications: SubscriptionNotification[] = [];
        
        subscriptions.forEach(subscription => {
          if (!subscription.member || !subscription.idSubscription) return;
          
          const daysRemaining = this.getDaysRemaining(subscription.endDate);
          const memberName = `${subscription.member.firstName || ''} ${subscription.member.lastName || ''}`;
          
          // Check for expired subscriptions
          if (subscription.status === Status.ACTIVE && daysRemaining <= 0) {
            notifications.push({
              id: subscription.idSubscription,
              memberId: subscription.member.idMember as number,
              memberName: memberName,
              type: 'expired',
              date: subscription.endDate as string,
              read: this.shownNotificationIds.has(subscription.idSubscription)
            });
          } 
          // Check for subscriptions expiring soon (within 14 days)
          else if (subscription.status === Status.ACTIVE && daysRemaining > 0 && daysRemaining <= 14) {
            notifications.push({
              id: subscription.idSubscription,
              memberId: subscription.member.idMember as number,
              memberName: memberName,
              type: 'expiring',
              date: subscription.endDate as string,
              daysRemaining: daysRemaining,
              read: this.shownNotificationIds.has(subscription.idSubscription)
            });
          }
        });
        
        // Sort notifications by most urgent first
        notifications.sort((a, b) => {
          if (a.type === 'expired' && b.type !== 'expired') return -1;
          if (a.type !== 'expired' && b.type === 'expired') return 1;
          return (a.daysRemaining || 0) - (b.daysRemaining || 0);
        });
        
        this.subscriptionNotifications = notifications;
        this.unreadCount = notifications.filter(n => !n.read).length;
        
        // Check for truly new notifications (not just updated counts)
        if (checkForNew) {
          const newNotifications = notifications.filter(n => !previousIds.has(n.id));
          
          if (newNotifications.length > 0) {
            this.showNewToasts(newNotifications);
          }
        } else if (this.firstLoadComplete === false) {
          // Only show toasts on first load (page refresh)
          const unreadNotifications = notifications.filter(n => !n.read);
          
          if (unreadNotifications.length > 0) {
            this.showToastNotifications();
          }
        }
      },
      error: (error) => {
        console.error('Error loading subscription notifications:', error);
      }
    });
  }
  
  // Show toast notifications for only new items
  showNewToasts(newNotifications: SubscriptionNotification[]) {
    if (newNotifications.length === 0) return;
    
    // Clear existing toasts first
    this.clearAllToasts();
    
    // Show up to maxToasts new notifications
    this.toastNotifications = newNotifications.slice(0, this.maxToasts);
    this.showToasts = true;
    
    // Set timeouts for each toast
    this.toastNotifications.forEach(toast => {
      // Add to shown notifications
      this.shownNotificationIds.add(toast.id);
      
      // Set a new timeout
      this.toastTimeouts[toast.id] = setTimeout(() => {
        this.dismissToast(toast.id);
      }, 8000); // 8 seconds per toast
    });
  }
  
  // Show toast notifications for unread items
  showToastNotifications() {
    // Get unread notifications
    const unreadNotifications = this.subscriptionNotifications.filter(n => !n.read);
    if (unreadNotifications.length === 0) {
      this.showToasts = false;
      this.toastNotifications = [];
      return;
    }
    
    // Show up to maxToasts notifications
    this.toastNotifications = unreadNotifications.slice(0, this.maxToasts);
    this.showToasts = true;
    
    // Set timeouts for each toast and mark as "shown"
    this.toastNotifications.forEach(toast => {
      // Add to shown notifications
      this.shownNotificationIds.add(toast.id);
      
      // Clear any existing timeout for this toast
      if (this.toastTimeouts[toast.id]) {
        clearTimeout(this.toastTimeouts[toast.id]);
      }
      
      // Set a new timeout
      this.toastTimeouts[toast.id] = setTimeout(() => {
        this.dismissToast(toast.id);
      }, 8000); // 8 seconds per toast
    });
  }

  // Dismiss a toast notification
  dismissToast(notificationId: number) {
    // Clear the timeout
    if (this.toastTimeouts[notificationId]) {
      clearTimeout(this.toastTimeouts[notificationId]);
      delete this.toastTimeouts[notificationId];
    }
    
    // Remove the toast from display
    this.toastNotifications = this.toastNotifications.filter(t => t.id !== notificationId);
    
    // If no more toasts, hide the container
    if (this.toastNotifications.length === 0) {
      this.showToasts = false;
    }
    
    // Get next notification to display if available
    const remainingUnread = this.subscriptionNotifications.filter(
      n => !n.read && !this.toastNotifications.some(t => t.id === n.id) && !this.shownNotificationIds.has(n.id)
    );
    
    if (remainingUnread.length > 0 && this.toastNotifications.length < this.maxToasts) {
      // Add the next notification
      const nextToast = remainingUnread[0];
      this.toastNotifications.push(nextToast);
      this.shownNotificationIds.add(nextToast.id);
      
      // Set timeout for the new toast
      this.toastTimeouts[nextToast.id] = setTimeout(() => {
        this.dismissToast(nextToast.id);
      }, 8000);
    }
  }
  
  // Clear all toast notifications
  clearAllToasts() {
    // Clear all timeouts
    Object.keys(this.toastTimeouts).forEach(id => {
      clearTimeout(this.toastTimeouts[parseInt(id)]);
      delete this.toastTimeouts[parseInt(id)];
    });
    
    // Clear notifications and hide container
    this.toastNotifications = [];
    this.showToasts = false;
  }
  
  // View subscription from toast
  viewToastSubscription(notification: SubscriptionNotification) {
    if (!notification) return;
    
    // Mark as read and navigate
    this.markAsRead(notification);
    this.router.navigate(['/subscriptions'], { 
      queryParams: { member: notification.memberId } 
    });
    
    // Dismiss this toast
    this.dismissToast(notification.id);
  }
  
  // Calculate days remaining until subscription ends
  getDaysRemaining(endDateStr: string | undefined): number {
    if (!endDateStr) return 0;
    
    const endDate = new Date(endDateStr);
    const today = new Date();
    
    // Set both dates to midnight for accurate day comparison
    endDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    
    const diffTime = endDate.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
  
  // Format date to be more readable
  formatDate(dateString: string | undefined): string {
    if (!dateString) return 'N/A';
    
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  }
  
  // Mark notification as read
  markAsRead(notification: SubscriptionNotification) {
    notification.read = true;
    this.shownNotificationIds.add(notification.id);
    this.unreadCount = this.subscriptionNotifications.filter(n => !n.read).length;
  }
  
  // Mark all notifications as read
  markAllAsRead() {
    this.subscriptionNotifications.forEach(notification => {
      notification.read = true;
      this.shownNotificationIds.add(notification.id);
    });
    this.unreadCount = 0;
    
    // Clear all toasts
    this.clearAllToasts();
  }
  
  // View subscription details
  viewSubscription(notification: SubscriptionNotification) {
    // Mark as read first
    this.markAsRead(notification);
    
    // Navigate to subscriptions page with filter
    this.router.navigate(['/subscriptions'], { 
      queryParams: { member: notification.memberId } 
    });
    
    // Close notification panel
    this.notificationsOpen = false;
  }
  
  getTitle(){
    var titlee = this.location.prepareExternalUrl(this.location.path());
    if(titlee.charAt(0) === '#'){
        titlee = titlee.slice(1);
    }

    for(var item = 0; item < this.listTitles.length; item++){
        if(this.listTitles[item].path === titlee){
            return this.listTitles[item].title;
        }
    }
    return 'Dashboard';
  }

  toggleNotifications() {
    this.notificationsOpen = !this.notificationsOpen;
    if (this.notificationsOpen) {
      this.userMenuOpen = false;
      
      // Mark all notifications as read when opening the notification panel
      this.markAllAsRead();
    }
  }

  toggleUserMenu() {
    this.userMenuOpen = !this.userMenuOpen;
    if (this.userMenuOpen) {
      this.notificationsOpen = false;
    }
  }

  @HostListener('document:click', ['$event'])
  onClick(event: MouseEvent) {
    if (!this.element.nativeElement.contains(event.target)) {
      this.notificationsOpen = false;
      this.userMenuOpen = false;
    }
  }
}