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
  
  constructor(
    private subscriptionService: SubscriptionService,
    private memberService: MemberService,
    private offerService: SubscriptionOfferService
  ) {}
  
  ngOnInit(): void {
    this.loadAllData();
  }
  
  loadAllData(): void {
    this.loading = true;
    
    // Load subscriptions
    this.subscriptionService.getAllSubscriptions().subscribe({
      next: (data) => {
        this.subscriptions = data;
        this.applyFilters();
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
      // Filter by status
      if (this.filterStatus !== 'ALL' && sub.status !== this.filterStatus) {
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
  
  // Group subscriptions by member or offer
  getGroupedSubscriptions(): { key: string, subscriptions: Subscription[] }[] {
    if (this.groupBy === 'none') {
      return [{ key: 'All Subscriptions', subscriptions: this.getCurrentItems() }];
    }
    
    const groupMap = new Map<string, Subscription[]>();
    
    this.getCurrentItems().forEach(sub => {
      let key = '';
      
      if (this.groupBy === 'member' && sub.member) {
        key = `${sub.member.firstName} ${sub.member.lastName}`;
      } else if (this.groupBy === 'offer' && sub.offer) {
        key = sub.offer.type;
      }
      
      if (!groupMap.has(key)) {
        groupMap.set(key, []);
      }
      
      groupMap.get(key)?.push(sub);
    });
    
    return Array.from(groupMap.entries()).map(([key, subs]) => ({ key, subscriptions: subs }));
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
        return 'badge-success';
      case Status.PENDING:
        return 'badge-warning';
      case Status.EXPIRED:
        return 'badge-danger';
      case Status.CANCELLED:
        return 'badge-dark';
      case Status.FROZEN:
        return 'badge-info';
      default:
        return 'badge-light';
    }
  }
  
  // Pagination controls
  goToPage(page: number): void {
    if (page >= 1 && page <= this.getTotalPages()) {
      this.currentPage = page;
    }
  }
  
  getTotalPages(): number {
    return Math.ceil(this.filteredSubscriptions.length / this.itemsPerPage);
  }
  
  getPages(): number[] {
    const totalPages = this.getTotalPages();
    const currentPage = this.currentPage;
    
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    
    if (currentPage <= 3) {
      return [1, 2, 3, 4, 5];
    }
    
    if (currentPage >= totalPages - 2) {
      return [totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    
    return [currentPage - 2, currentPage - 1, currentPage, currentPage + 1, currentPage + 2];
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
    
    this.subscriptionService.updateSubscription(this.editingSubscription).subscribe({
      next: (updated) => {
        // Update subscription in the list
        const index = this.subscriptions.findIndex(s => 
          s.idSubscription === updated.idSubscription);
        
        if (index !== -1) {
          this.subscriptions[index] = updated;
          this.applyFilters();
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
  
  // Get progress percentage for subscription
  getProgressPercentage(startDateStr: string | undefined, endDateStr: string | undefined): number {
    if (!startDateStr || !endDateStr) return 0;
    
    const startDate = new Date(startDateStr).getTime();
    const endDate = new Date(endDateStr).getTime();
    const today = new Date().getTime();
    
    // If expired or not started yet
    if (today > endDate) return 100;
    if (today < startDate) return 0;
    
    const totalDuration = endDate - startDate;
    const elapsed = today - startDate;
    
    return Math.min(100, Math.round((elapsed / totalDuration) * 100));
  }
  
  // Calculate payment progress percentage
  getPaymentProgress(paid: number | undefined, total: number | undefined): number {
    if (typeof paid !== 'number' || typeof total !== 'number' || total === 0) return 0;
    return Math.min(100, Math.round((paid / total) * 100));
  }
  
  // Get the count of active subscriptions
  getActiveSubscriptionsCount(): number {
    return this.subscriptions.filter(s => s.status === 'ACTIVE').length;
  }

  // Get the count of expiring soon subscriptions
  getExpiringSoonCount(): number {
    return this.subscriptions.filter(s => 
      s.status === 'ACTIVE' && this.getDaysRemaining(s.endDate) <= 14 && this.getDaysRemaining(s.endDate) > 0
    ).length;
  }

  // Get the count of expired subscriptions
  getExpiredSubscriptionsCount(): number {
    return this.subscriptions.filter(s => s.status === 'EXPIRED').length;
  }

  // Calculate the total revenue
  getTotalRevenue(): number {
    return this.subscriptions.reduce((sum, s) => sum + (s.montantPaye || 0), 0);
  }
}
