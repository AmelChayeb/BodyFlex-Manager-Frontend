import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from '../../../models/Subscription';
import { SubscriptionService } from '../../../services/susbcription/susbcription';
import { MemberService } from '../../../services/member/member';
import { SubscriptionOfferService } from '../../../services/offers/subscription-offer';
import { Status } from '../../../models/Status';
import { Member } from '../../../models/Member';
import { SubscriptionOffer } from '../../../models/SubscriptionOffer';
import { Duration } from '../../../models/Duration';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-susbscriptions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './susbscriptions.html',
  styleUrl: './susbscriptions.css'
})
export class Susbscriptions implements OnInit {
  // Main data arrays
  subscriptions: Subscription[] = [];
  filteredSubscriptions: Subscription[] = [];
  members: Member[] = [];
  offers: SubscriptionOffer[] = [];
  
  // Loading states
  loading: boolean = false;
  showNotification: boolean = false;
  notificationMessage: string = '';
  
  // Filter options
  statusOptions = Object.values(Status);
  filterStatus: string = 'ALL';
  filterMember: number | null = null;
  filterOffer: number | null = null;
  searchTerm: string = '';
  
  // View options
  groupBy: 'none' | 'member' | 'offer' = 'none';
  currentPage: number = 1;
  itemsPerPage: number = 10;
  sortField: string = 'startDate';
  sortDirection: 'asc' | 'desc' = 'desc';
  
  // Edit subscription modal
  showEditModal: boolean = false;
  editingSubscription: Subscription | null = null;
  activeSubscriptionsCount = 0;
  expiringSoonCount = 0;
  expiredSubscriptionsCount = 0;
  totalRevenue = 0;
  groupedSubscriptions: { key: string, subscriptions: Subscription[] }[] = [];

  constructor(
    private subscriptionService: SubscriptionService,
    private memberService: MemberService,
    private offerService: SubscriptionOfferService
  ) {}
  
  ngOnInit(): void {
    this.loadAllData();
    // Initialize statusOptions from Status enum
    this.statusOptions = Object.values(Status);
  }
  updateComputedValues(): void {
  // Count active subscriptions (not expired and not cancelled)
  this.activeSubscriptionsCount = this.filteredSubscriptions.filter(s => 
    s.status === Status.ACTIVE && this.getDaysRemaining(s.endDate) > 0
  ).length;

  // Fix expiring soon calculation - only count active subscriptions expiring within 14 days
  this.expiringSoonCount = this.filteredSubscriptions.filter(s => {
    if (s.status !== Status.ACTIVE || !s.endDate) return false;
    
    const daysRemaining = this.getDaysRemaining(s.endDate);
    return daysRemaining <= 14 && daysRemaining > 0;
  }).length;

  // Fix expired subscriptions count - count anything with end date in the past or status=EXPIRED
  this.expiredSubscriptionsCount = this.filteredSubscriptions.filter(s => {
    if (s.status === Status.EXPIRED) return true;
    if (!s.endDate) return false;
    
    return this.getDaysRemaining(s.endDate) <= 0;
  }).length;

  // Total revenue calculation - use filtered subscriptions for consistency
  this.totalRevenue = this.filteredSubscriptions.reduce((sum, s) => sum + (s.montantPaye || 0), 0);
  
  console.log('Updated computed values:', {
    active: this.activeSubscriptionsCount,
    expiring: this.expiringSoonCount,
    expired: this.expiredSubscriptionsCount,
    revenue: this.totalRevenue
  });
}

  loadAllData(): void {
    this.loading = true;
    
    // Load subscriptions
    this.subscriptionService.getAllSubscriptions().subscribe({
      next: (data) => {
        this.subscriptions = data;
        
        // Check and update subscription statuses based on dates
        this.updateSubscriptionStatuses();
        
        this.applyFilters();
        this.updateComputedValues();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading subscriptions:', error);
        this.showNotification = true;
        this.notificationMessage = '❌ Failed to load subscriptions';
        this.loading = false;
        setTimeout(() => this.showNotification = false, 3000);
      }
    });
    
    // Load members for filters
    this.memberService.getAllMembers().subscribe({
      next: (data) => this.members = data,
      error: (error) => console.error('Error loading members:', error)
    });
    
    // Load offers for filters
    this.offerService.getAllOffers().subscribe({
      next: (data) => this.offers = data,
      error: (error) => console.error('Error loading offers:', error)
    });
  }
  
  // Apply filters to subscriptions
  applyFilters(): void {
    this.filteredSubscriptions = this.subscriptions.filter(sub => {
      // Get the effective status based on end date
      const effectiveStatus = this.getEffectiveStatus(sub);
      
      // Filter by status (ALL is a special case, not from enum)
      if (this.filterStatus !== 'ALL' && effectiveStatus !== this.filterStatus) {
        return false;
      }
      
      // Filter by member
      if (this.filterMember && sub.member?.idMember !== this.filterMember) {
        return false;
      }
      
      // Filter by offer
      if (this.filterOffer && sub.offer?.idOffer !== this.filterOffer) {
        return false;
      }
      
      // Search by member name or offer type
      if (this.searchTerm) {
        const searchLower = this.searchTerm.toLowerCase();
        const memberName = `${sub.member?.firstName || ''} ${sub.member?.lastName || ''}`.toLowerCase();
        const offerType = sub.offer?.type?.toLowerCase() || '';
        
        if (!memberName.includes(searchLower) && !offerType.includes(searchLower)) {
          return false;
        }
      }
      
      return true;
    });
    
    // Apply sorting
    this.sortSubscriptions();
    
    // Update computed values and grouped subscriptions
    this.updateComputedValues();
    this.updateGroupedSubscriptions();
      }
  updateGroupedSubscriptions(): void {
  if (this.groupBy === 'none') {
    this.groupedSubscriptions = [{ key: 'All Subscriptions', subscriptions: this.getCurrentItems() }];
  } else {
    const groupMap = new Map<string, Subscription[]>();
    this.getCurrentItems().forEach(sub => {
      const key = this.groupBy === 'member'
        ? `${sub.member?.firstName} ${sub.member?.lastName}`
        : sub.offer?.type || 'Unknown';
      if (!groupMap.has(key)) groupMap.set(key, []);
      groupMap.get(key)?.push(sub);
    });
    this.groupedSubscriptions = Array.from(groupMap.entries()).map(([key, subs]) => ({ key, subscriptions: subs }));
  }
}

  // Sort subscriptions based on current sort field and direction
  sortSubscriptions(): void {
    this.filteredSubscriptions.sort((a, b) => {
      let valueA: any;
      let valueB: any;
      
      switch (this.sortField) {
        case 'startDate':
          valueA = new Date(a.startDate || '').getTime();
          valueB = new Date(b.startDate || '').getTime();
          break;
        case 'endDate':
          valueA = new Date(a.endDate || '').getTime();
          valueB = new Date(b.endDate || '').getTime();
          break;
        case 'memberName':
          valueA = `${a.member?.firstName || ''} ${a.member?.lastName || ''}`;
          valueB = `${b.member?.firstName || ''} ${b.member?.lastName || ''}`;
          break;
        case 'offerType':
          valueA = a.offer?.type || '';
          valueB = b.offer?.type || '';
          break;
        case 'price':
          valueA = a.offer?.price || 0;
          valueB = b.offer?.price || 0;
          break;
        default:
          return 0;
      }
      
      const sortOrder = this.sortDirection === 'asc' ? 1 : -1;
      
      if (valueA < valueB) return -1 * sortOrder;
      if (valueA > valueB) return 1 * sortOrder;
      return 0;
    });
  }
  
  // Change sort field
  changeSort(field: string): void {
    if (this.sortField === field) {
      // Toggle direction if same field clicked
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortField = field;
      this.sortDirection = 'asc';
    }
    
    this.sortSubscriptions();
  }
  
  // Get sorted items for current page
  getCurrentItems(): Subscription[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    return this.filteredSubscriptions.slice(startIndex, startIndex + this.itemsPerPage);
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
  
  // Format duration for display
  getDurationText(duration: Duration | undefined): string {
    if (!duration) return 'N/A';
    
    switch (duration) {
      case Duration.ONE_MONTH:
        return '1 Month';
      case Duration.THREE_MONTHS:
        return '3 Months';
      case Duration.SIX_MONTHS:
        return '6 Months';
      case Duration.ONE_YEAR:
        return '1 Year';
      case Duration.FOUR_SESSIONS:
        return '4 Sessions';
      case Duration.SIX_SESSIONS:
        return '6 Sessions';
      case Duration.EIGHT_SESSIONS:
        return '8 Sessions';
      default:
        return String(duration).replace('_', ' ').toLowerCase();
    }
  }
  
  // Get status badge class based on subscription status
  getStatusBadgeClass(status: Status | undefined): string {
    if (!status) return 'badge-light';
    
    switch (status) {
      case Status.ACTIVE:
        // For active subscriptions, check if they're expiring soon
        if (this.editingSubscription) {
          const daysRemaining = this.getDaysRemaining(this.editingSubscription.endDate);
          if (daysRemaining <= 14 && daysRemaining > 0) {
            return 'badge-warning'; // Use warning color for expiring soon
          }
        }
        return 'badge-success';
      case Status.PENDING:
        return 'badge-warning';
      case Status.EXPIRED:
        return 'badge-danger';
      case Status.CANCELLED:
        return 'badge-dark';
      default:
        return 'badge-light';
    }
  }

  // Add this overload to check expiration for any subscription
  getStatusBadgeClassForSubscription(subscription: Subscription): string {
    if (!subscription.status) return 'badge-light';
    
    // If it's active, check if it's expiring soon
    if (subscription.status === Status.ACTIVE) {
      const daysRemaining = this.getDaysRemaining(subscription.endDate);
      if (daysRemaining <= 14 && daysRemaining > 0) {
        return 'badge-warning'; // Use warning color for expiring soon
      }
      return 'badge-success';
    }
    
    // For other statuses, use the regular method
    return this.getStatusBadgeClass(subscription.status);
  }
  
  // Edit subscription
  openEditModal(subscription: Subscription): void {
    this.editingSubscription = { ...subscription };
    this.showEditModal = true;
  }
  
  closeEditModal(): void {
    this.showEditModal = false;
    this.editingSubscription = null;
  }
  
  saveEditedSubscription(): void {
    if (!this.editingSubscription) return;
    
    // Debugging
    console.log('Before formatting - endDate:', this.editingSubscription.endDate);
    
    // Create a copy to avoid direct mutation
    const subscriptionToUpdate = { ...this.editingSubscription };
    
    // Make sure both dates are present
    if (!subscriptionToUpdate.endDate) {
      // Auto-calculate end date if missing
      this.calculateEndDate();
      subscriptionToUpdate.endDate = this.editingSubscription.endDate;
    }
    
    // Ensure dates are properly formatted as ISO strings
    if (subscriptionToUpdate.startDate) {
      // Always create a new Date from the value to ensure proper formatting
      const startDate = new Date(subscriptionToUpdate.startDate);
      // Format as ISO string
      subscriptionToUpdate.startDate = startDate.toISOString();
      console.log('Formatted startDate:', subscriptionToUpdate.startDate);
    }
    
    if (subscriptionToUpdate.endDate) {
      // Always create a new Date from the value to ensure proper formatting
      const endDate = new Date(subscriptionToUpdate.endDate);
      // Format as ISO string
      subscriptionToUpdate.endDate = endDate.toISOString();
      console.log('Formatted endDate:', subscriptionToUpdate.endDate);
    }
    
    // Debugging
    console.log('Sending subscription to update:', subscriptionToUpdate);
    
    // Now send the properly formatted subscription to the backend
    this.subscriptionService.updateSubscription(subscriptionToUpdate).subscribe({
      next: (updated) => {
        console.log('Received updated subscription:', updated);
        // Update subscription in the list
        const index = this.subscriptions.findIndex(s => 
          s.idSubscription === updated.idSubscription);
        
        if (index !== -1) {
          this.subscriptions[index] = updated;
          
          // Check if the status needs to be updated based on the new dates
          const effectiveStatus = this.getEffectiveStatus(updated);
          if (effectiveStatus !== updated.status) {
            // Update the status in the backend
            const statusUpdatedSubscription = { ...updated, status: effectiveStatus };
            this.subscriptionService.updateSubscription(statusUpdatedSubscription).subscribe({
              next: (finalUpdated) => {
                this.subscriptions[index] = finalUpdated;
                this.applyFilters();
                // Make sure to update computed values
                this.updateComputedValues();
              },
              error: (err) => console.error('Error updating status:', err)
            });
          } else {
            this.applyFilters();
            // Make sure to update computed values
            this.updateComputedValues();
          }
        }
        
        this.showNotification = true;
        this.notificationMessage = '✅ Subscription updated successfully';
        setTimeout(() => this.showNotification = false, 3000);
        this.closeEditModal();
      },
      error: (error) => {
        console.error('Error updating subscription:', error);
        this.showNotification = true;
        this.notificationMessage = '❌ Failed to update subscription';
        setTimeout(() => this.showNotification = false, 3000);
      }
    });
  }
  
  // Delete subscription
  deleteSubscription(id: number): void {
    if (confirm('Are you sure you want to delete this subscription?')) {
      this.subscriptionService.deleteSubscription(id).subscribe({
        next: () => {
          this.subscriptions = this.subscriptions.filter(s => s.idSubscription !== id);
          this.applyFilters();
          // Update computed values after deletion
          this.updateComputedValues();
          
          this.showNotification = true;
          this.notificationMessage = '✅ Subscription deleted successfully';
          setTimeout(() => this.showNotification = false, 3000);
        },
        error: (error) => {
          console.error('Error deleting subscription:', error);
          this.showNotification = true;
          this.notificationMessage = '❌ Failed to delete subscription';
          setTimeout(() => this.showNotification = false, 3000);
        }
      });
    }
  }
  
 
  // Calculate payment progress percentage
  getPaymentProgress(paid: number | undefined, total: number | undefined): number {
    if (typeof paid !== 'number' || typeof total !== 'number' || total === 0) return 0;
    return Math.min(100, Math.round((paid / total) * 100));
  }

  // Add this getter to the Subscriptions class
  get remainingAmount(): number {
    if (!this.editingSubscription || !this.editingSubscription.offer) {
      return 0; // Default to 0 if no subscription or offer is selected
    }

    const totalPrice = this.editingSubscription.offer.price || 0;
    const amountPaid = this.editingSubscription.montantPaye || 0;

    return Math.max(0, totalPrice - amountPaid); // Ensure it doesn't go below 0
  }

  // Add this method to your component
  calculateEndDate(): void {
    if (!this.editingSubscription || !this.editingSubscription.startDate || !this.editingSubscription.offer?.duration) {
      return;
    }
    
    const startDate = new Date(this.editingSubscription.startDate);
    const duration = this.editingSubscription.offer.duration;
    let endDate = new Date(startDate);
    
    switch (duration) {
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
      case Duration.FOUR_SESSIONS:
      case Duration.SIX_SESSIONS:
      case Duration.EIGHT_SESSIONS:
        // For session-based subscriptions, default to 30 days
        endDate.setDate(endDate.getDate() + 30);
        break;
    }
    
    // Update the end date in ISO format
    this.editingSubscription.endDate = endDate.toISOString().split('T')[0];
  }

  // Add a method to determine the effective status based on end date
  getEffectiveStatus(subscription: Subscription): Status {
    // If no end date or no status, keep as PENDING
    if (!subscription.endDate) {
      return subscription.status || Status.PENDING;
    }

    const daysRemaining = this.getDaysRemaining(subscription.endDate);
    
    // If end date has passed, mark as EXPIRED
    if (daysRemaining <= 0) {
      return Status.EXPIRED;
    }
    
    // Otherwise, return the current status
    return subscription.status || Status.PENDING;
  }

  // Add this new method to update subscription statuses in the database
  updateSubscriptionStatuses(): void {
    const subscriptionsToUpdate: Subscription[] = [];
    
    this.subscriptions.forEach(subscription => {
      const effectiveStatus = this.getEffectiveStatus(subscription);
      
      // If the effective status is different from the current status, update it
      if (effectiveStatus !== subscription.status) {
        const updatedSubscription = { ...subscription, status: effectiveStatus };
        subscriptionsToUpdate.push(updatedSubscription);
      }
    });
    
    // If we have subscriptions to update, send them to the backend
    if (subscriptionsToUpdate.length > 0) {
      console.log(`Updating ${subscriptionsToUpdate.length} subscription statuses...`);
      
      // Use forkJoin to update all subscriptions at once
      const updateRequests = subscriptionsToUpdate.map(sub => 
        this.subscriptionService.updateSubscription(sub)
      );
      
      forkJoin(updateRequests).subscribe({
        next: (results) => {
          console.log(`Successfully updated ${results.length} subscription statuses`);
          
          // Update the subscriptions in the local array
          results.forEach(updatedSub => {
            const index = this.subscriptions.findIndex(s => s.idSubscription === updatedSub.idSubscription);
            if (index !== -1) {
              this.subscriptions[index] = updatedSub;
            }
          });
          
          // Reapply filters and update computed values
          this.applyFilters();
          this.updateComputedValues();
        },
        error: (error) => {
          console.error('Error updating subscription statuses:', error);
          this.showNotification = true;
          this.notificationMessage = '❌ Failed to update subscription statuses';
          setTimeout(() => this.showNotification = false, 3000);
        }
      });
    }
  }
}
