import { Component, OnInit } from '@angular/core';
import { Member } from '../../../models/Member';
import { MemberService } from '../../../services/member/member';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProgramType } from '../../../models/ProgramType';
import { SubscriptionOfferService } from '../../../services/offers/subscription-offer';
import { SubscriptionOffer } from '../../../models/SubscriptionOffer';
import { SubscriptionService } from '../../../services/susbcription/susbcription';
import { Status } from '../../../models/Status';
import { Subscription } from '../../../models/Subscription';
import { Router } from '@angular/router'; // Import Router

@Component({
  selector: 'app-members',
  standalone: true,
  imports: [ FormsModule, CommonModule ],
  templateUrl: './members.html',
  styleUrls: ['./members.css']
})
export class Members implements OnInit {
  members: Member[] = [];
  filteredMembers: Member[] = [];
  selectedClass: string = 'all';
  searchTerm: string = '';
  showAddMember = false;
  newMember: Member = {
    idMember: undefined,
    firstName: '',
    lastName: '',
    age: undefined,
    phoneNumber: '',
    programType: ProgramType.NATATION, 

  };
  showNotification = false;
  notificationMessage = '';

  programTypes = Object.values(ProgramType);
  loading = false;

  // Add edit related properties
  showEditMember = false;
  editingMember: Member | null = null;

  // Add view profile related properties
  showViewMember = false;
  viewingMember: Member | null = null;
  memberSubscriptions: any[] = [];
  loadingMemberDetails = false;

  // Add subscription offer related properties
  availableOffers: SubscriptionOffer[] = [];
  selectedOfferId: number | null = null;
  loadingOffers = false;

  // Add subscription properties
  newSubscription = {
    startDate: this.formatDate(new Date()),
    endDate: this.formatDate(this.addMonths(new Date(), 1)),
    status: Status.ACTIVE,
    montantPaye: 0,
    montantRestant: 0
  };

  // Edit subscription related properties
  editSelectedOfferId: number | null = null;
  editSubscription = {
    startDate: this.formatDate(new Date()),
    endDate: this.formatDate(this.addMonths(new Date(), 1)),
    status: Status.ACTIVE,
    montantPaye: 0,
    montantRestant: 0,
    idSubscription: null as number | null
  };

  // Status options for dropdown
  statusOptions = Object.values(Status);

  // Add a property to store validation errors
  validationErrors: { [key: string]: string } = {};

  // Add to members.ts file
  // Add properties to track the add subscription modal state
  showAddSubscriptionModal = false;
  memberForNewSubscription: Member | null = null;
  newMemberSubscription = {
    startDate: this.formatDate(new Date()),
    endDate: this.formatDate(this.addMonths(new Date(), 1)),
    status: Status.ACTIVE,
    montantPaye: 0,
    montantRestant: 0
  };
  selectedSubscriptionOfferId: number | null = null;

  // For the Add Subscription modal
  newSubscriptionProgramType: ProgramType = ProgramType.NATATION;

  // Add this property to your component
  memberAllSubscriptions: { [key: number]: any[] } = {};

  constructor(
    private memberService: MemberService, 
    private offerService: SubscriptionOfferService,
    private subscriptionService: SubscriptionService,
    private router: Router // Inject Router
  ) {}
// Navigate to the Subscriptions page
  goToSubscriptions(): void {
    this.router.navigate(['/subscriptions']); // Adjust the route as needed
  }
  ngOnInit(): void {
    this.loadMembers();
    this.loadSubscriptionOffers();
  }

  // Load all members from backend
  loadMembers(): void {
    this.loading = true;
    this.memberService.getAllMembers().subscribe({
      next: (data) => {
        this.members = data;
        this.filteredMembers = data;

        // Load all subscriptions for each member
        this.members.forEach((member) => {
          if (member.idMember) {
            this.memberService.getSubscriptionsByMember(member.idMember).subscribe({
              next: (subscriptions) => {
                if (subscriptions && subscriptions.length > 0) {
                  // Store the first subscription for backward compatibility
                  this.memberSubscriptions[member.idMember as number] = subscriptions[0];
                  // Store all subscriptions
                  this.memberAllSubscriptions[member.idMember as number] = subscriptions;
                } else {
                  this.memberSubscriptions[member.idMember as number] = null;
                  this.memberAllSubscriptions[member.idMember as number] = [];
                }
              },
              error: (err) => {
                console.error(`Error loading subscription for member ${member.idMember}:`, err);
                this.memberSubscriptions[member.idMember as number] = null;
                this.memberAllSubscriptions[member.idMember as number] = [];
              }
            });
          }
        });

        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading members:', err);
        this.loading = false;
      }
    });
  }

  // Load all subscription offers
  loadSubscriptionOffers(): void {
    this.loadingOffers = true;
    this.offerService.getAllOffers().subscribe({
      next: (offers) => {
        this.availableOffers = offers;
        this.loadingOffers = false;
        if (offers.length > 0) {
          this.selectedOfferId = offers[0].idOffer || null;
        }
      },
      error: (err) => {
        console.error('Error loading subscription offers:', err);
        this.loadingOffers = false;
      }
    });
  }

  // Filter by program type
  filterByClass(classType: string): void {
    this.selectedClass = classType;
    
    if (classType === 'all') {
      this.filteredMembers = this.members; // Show all members
    } else {
      // Filter members by program type or subscription program type
      this.filteredMembers = this.members.filter(member => {
        // Check member's primary program type
        const matchesPrimaryType = member.programType?.toLowerCase() === classType.toLowerCase();
        
        // Check if any of member's subscriptions have this program type
        const hasMatchingSubscription = member.idMember !== undefined && 
          this.getMemberSubscriptionTypes(member.idMember)
            .some(type => type.toLowerCase() === classType.toLowerCase());
        
        // Return true if either condition is met
        return matchesPrimaryType || hasMatchingSubscription;
      });
    }
    
    // Apply search filter if there's an active search term
    if (this.searchTerm) {
      this.filteredMembers = this.filteredMembers.filter(member => {
        return member.firstName?.toLowerCase().includes(this.searchTerm) ||
               member.lastName?.toLowerCase().includes(this.searchTerm) ||
               member.phoneNumber?.includes(this.searchTerm);
      });
    }
  }

  // Search filter
  onSearch(event: Event): void {
    this.searchTerm = (event.target as HTMLInputElement).value.toLowerCase();
    this.applyFilters();
  }

  // Apply both search + class filter
  private applyFilters(): void {
    this.filteredMembers = this.members.filter(member => {
      const matchesSearch =
        member.firstName?.toLowerCase().includes(this.searchTerm) ||
        member.lastName?.toLowerCase().includes(this.searchTerm) ||
        member.phoneNumber?.includes(this.searchTerm);

      const matchesClass =
        this.selectedClass === 'all' ||
        member.programType?.toLowerCase() === this.selectedClass;

      return matchesSearch && matchesClass;
    });
  }

  openAddMember() {
    this.showAddMember = true;
  }

  closeAddMember() {
    this.showAddMember = false;
  }

  // Helper function to format date to YYYY-MM-DD
  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Helper function to add months to a date
  addMonths(date: Date, months: number): Date {
    const result = new Date(date);
    result.setMonth(result.getMonth() + months);
    return result;
  }

// Helper function to add weeks to a date
addWeeks(date: string | Date, weeks: number): Date {
  if (!date || isNaN(weeks)) return new Date(); // handle missing inputs safely

  const start = new Date(date);
  if (isNaN(start.getTime())) return new Date(); // invalid date check

  // Calculate new date
  const end = new Date(start);
  end.setDate(start.getDate() + weeks * 7);

  return end;
}


  // Update end date based on selected offer
 updateEndDateFromOffer(): void {
  if (!this.selectedOfferId) return;

  const selectedOffer = this.availableOffers.find(offer => offer.idOffer === this.selectedOfferId);
  if (!selectedOffer) return;

  const startDate = new Date(this.newSubscription.startDate);
  let endDate = new Date(startDate);

  switch (selectedOffer.duration) {
    case 'ONE_MONTH':
      endDate = this.addMonths(startDate, 1);
      break;
    case 'THREE_MONTHS':
      endDate = this.addMonths(startDate, 3);
      break;
    case 'SIX_MONTHS':
      endDate = this.addMonths(startDate, 6);
      break;
    case 'ONE_YEAR':
      endDate = this.addMonths(startDate, 12);
      break;
    case 'FOUR_SESSIONS':
      endDate = this.addWeeks(startDate, 4);
      break;
    case 'SIX_SESSIONS':
      endDate = this.addWeeks(startDate, 6);
      break;
    case 'EIGHT_SESSIONS':
      endDate = this.addWeeks(startDate, 8);
      break;
    default:
      // fallback (avoid null)
      endDate = this.addMonths(startDate, 1);
      break;
  }

  this.newSubscription.endDate = this.formatDate(endDate);

  if (selectedOffer.price) {
    this.newSubscription.montantRestant = selectedOffer.price;
  }

  console.log('Updated End Date:', this.newSubscription.endDate);
}


  // Update when offer is selected
  onOfferSelect(offerId: number): void {
    this.selectedOfferId = offerId;
    this.updateEndDateFromOffer();
  }

 // Update the remaining amount calculation
updateRemainingAmount(): void {
  // Make sure we have a selected offer
  const selectedOffer = this.availableOffers.find(offer => offer.idOffer === this.selectedOfferId);
  
  if (!selectedOffer) {
    this.newSubscription.montantRestant = 0;
    return;
  }
  
  // Get the offer price
  const offerPrice = selectedOffer.price || 0;
  
  // Get the amount paid (or default to 0 if undefined or null)
  const amountPaid = this.newSubscription.montantPaye || 0;
  
  // Calculate remaining amount
  this.newSubscription.montantRestant = Math.max(0, offerPrice - amountPaid);
  
  // Log to verify calculation
  console.log('Offer Price:', offerPrice);
  console.log('Amount Paid:', amountPaid);
  console.log('Amount Remaining:', this.newSubscription.montantRestant);
}

  // Validation function
  validateForm(formType: 'add' | 'edit'): boolean {
    this.validationErrors = {}; // Reset errors

    // Validate required fields
    const member = formType === 'add' ? this.newMember : this.editingMember;
    const subscription = formType === 'add' ? this.newSubscription : this.editSubscription;

    if (!member?.firstName) {
      this.validationErrors['firstName'] = 'First Name is required.';
    }
    if (!member?.lastName) {
      this.validationErrors['lastName'] = 'Last Name is required.';
    }
    if (!member?.age) {
      this.validationErrors['age'] = 'Age is required.';
    }
    if (!member?.phoneNumber) {
      this.validationErrors['phoneNumber'] = 'Phone Number is required.';
    }
    if (!member?.programType) {
      this.validationErrors['programType'] = 'Program Type is required.';
    }

    // Validate subscription fields
    if (!subscription.startDate) {
      this.validationErrors['startDate'] = 'Start Date is required.';
    }
    if (!subscription.endDate) {
      this.validationErrors['endDate'] = 'End Date is required.';
    }
    if (!subscription.status) {
      this.validationErrors['status'] = 'Status is required.';
    }

    // Validate montantPaye
    const selectedOfferId = formType === 'add' ? this.selectedOfferId : this.editSelectedOfferId;
    const selectedOffer = this.availableOffers.find(offer => offer.idOffer === selectedOfferId);

    if (selectedOffer) {
      if (subscription.montantPaye > selectedOffer.price) {
        this.validationErrors['montantPaye'] = `Amount Paid cannot exceed the offer price of ${selectedOffer.price} DT.`;
      }
    }

    // Return true if no errors
    return Object.keys(this.validationErrors).length === 0;
  }

  // Submit Add Member Form
  submitAddMember(): void {
    
    if (!this.validateForm('add')) {
      return; // Stop submission if validation fails
    }

    // Proceed with form submission logic
    this.memberService.addMember(this.newMember).subscribe({
      next: (member) => {
        if (this.selectedOfferId && member.idMember) {
          // Format dates properly before sending
          const formattedStartDate = this.formatDateForBackend(this.newSubscription.startDate);
          const formattedEndDate = this.formatDateForBackend(this.newSubscription.endDate);
          
          // Create a formatted subscription object
          const formattedSubscription = {
            startDate: formattedStartDate,
            endDate: formattedEndDate,
            status: this.newSubscription.status,
            montantPaye: this.newSubscription.montantPaye,
            montantRestant: this.newSubscription.montantRestant
          };
          
          console.log('Sending subscription with dates:', {
            start: formattedStartDate,
            end: formattedEndDate
          });
          
          this.subscriptionService.addSubscription(
            member.idMember, 
            this.selectedOfferId, 
            this.newSubscription.montantPaye 
          ).subscribe({
            next: () => {
              this.showAddMember = false;
              this.showNotification = true;
              this.notificationMessage = `🎉 Member "${member.firstName} ${member.lastName}" added with subscription!`;
              setTimeout(() => {
                this.showNotification = false;
                location.reload(); // Reload the page to reflect changes
              }, 1500);
            },
            error: (err) => {
              console.error('Error adding subscription:', err);
              this.showNotification = true;
              this.notificationMessage = `⚠️ Member added but failed to add subscription!`;
              setTimeout(() => (this.showNotification = false), 3000);
            },
          });
        } else {
          this.showAddMember = false;
          this.showNotification = true;
          this.notificationMessage = `🎉 Member "${member.firstName} ${member.lastName}" added!`;
          setTimeout(() => {
            this.showNotification = false;
            location.reload(); // Reload the page to reflect changes
          }, 1500);
        }
      },
      error: (err) => {
        console.error('Error adding member:', err);
        this.showNotification = true;
        this.notificationMessage = '❌ Failed to add member. Please try again!';
        setTimeout(() => (this.showNotification = false), 3000);
      },
    });
  }

  // Add this new helper method to format dates consistently
formatDateForBackend(dateString: string): string {
  // Create a new Date object to ensure consistent format
  const date = new Date(dateString);
  
  // Force date to noon to avoid timezone issues
  date.setHours(12, 0, 0, 0);
  
  // Return as ISO string for the backend
  return date.toISOString();
}

  // Submit Edit Member Form
submitEditMember(): void {
    if (!this.validateForm('edit')) {
    return; 
  }
  if (!this.editingMember || !this.editingMember.firstName || !this.editingMember.lastName) {
    return; 
  }

  // Update the member details
  this.memberService.updateMember(this.editingMember).subscribe({
    next: (member) => {
      // Handle subscription update if a subscription exists
      if (this.editSubscription.idSubscription && member.idMember) {
        const selectedOffer = this.availableOffers.find(offer => offer.idOffer === this.editSelectedOfferId);

        const updatedSubscription: Subscription = {
          idSubscription: this.editSubscription.idSubscription,
          startDate: this.editSubscription.startDate,
          endDate: this.editSubscription.endDate,
          status: this.editSubscription.status,
          montantPaye: this.editSubscription.montantPaye,
          montantRestant: this.editSubscription.montantRestant,
          member: member,
          offer: selectedOffer as SubscriptionOffer // Ensure the offer object is included
        };

        // Call the subscription update service
        this.subscriptionService.updateSubscription(updatedSubscription).subscribe({
          next: () => this.completeEditMember(member),
          error: (err) => {
            console.error('❌ Error updating subscription:', err);
            this.completeEditMember(member, true); // Handle subscription error
          }
        });
      } else {
        // No subscription to update, just complete the member update
        this.completeEditMember(member);
      }
    },
    error: (err) => {
      console.error('❌ Error updating member:', err);
      this.showNotification = true;
      this.notificationMessage = '❌ Failed to update member. Please try again!';
      setTimeout(() => (this.showNotification = false), 3000);
    }
  });
}

  // Filter subscription offers by program type
  getMatchingOffers(): SubscriptionOffer[] {
    if (!this.newMember.programType) return this.availableOffers;
    return this.availableOffers.filter(
      offer => offer.type === this.newMember.programType
    );
  }

  // Get readable duration text
  getDurationText(duration: string): string {
    if (!duration) return 'Unknown';
    
    switch(duration) {
      case 'ONE_MONTH': return '1 Month';
      case 'THREE_MONTHS': return '3 Months';
      case 'FOUR_SESSIONS': return '4 Sessions';
      case 'SIX_SESSIONS': return '6 Sessions';
      case 'EIGHT_SESSIONS': return '8 Sessions';
      case 'SIX_MONTHS': return '6 Months';
      case 'ONE_YEAR': return '1 Year';
      default: return duration;
    }
  }
  deleteMember(member: Member): void {
    if (!member.idMember) return;
    this.memberService.deleteMember(member.idMember).subscribe({
      next: () => {
        this.showNotification = true;
        this.notificationMessage = `🗑️ Member "${member.firstName} ${member.lastName}" deleted!`;
        setTimeout(() => {
          this.showNotification = false;
          location.reload(); // Reload the whole page
        }, 1500);
      },
      error: () => {
        this.showNotification = true;
        this.notificationMessage = '❌ Failed to delete member. Please try again!';
        setTimeout(() => this.showNotification = false, 3000);
      }
    });
  }

  // Open edit member modal
  openEditMember(member: Member): void {
    this.showEditMember = true;
    // Create a deep copy to avoid modifying the original directly
    this.editingMember = {
      idMember: member.idMember,
      firstName: member.firstName,
      lastName: member.lastName,
      age: member.age,
      phoneNumber: member.phoneNumber,
      programType: member.programType
    };
    
    // Load subscription data if exists
    if (member.idMember && this.memberSubscriptions[member.idMember]) {
      const subscription = this.memberSubscriptions[member.idMember];
      this.editSelectedOfferId = subscription.offer?.idOffer || null;
      this.editSubscription = {
        startDate: subscription.startDate || this.formatDate(new Date()),
        endDate: subscription.endDate || this.formatDate(this.addMonths(new Date(), 1)),
        status: subscription.status || Status.ACTIVE,
        montantPaye: subscription.montantPaye || 0,
        montantRestant: subscription.montantRestant || 0,
        idSubscription: subscription.idSubscription || null
      };
    } else {
      // Reset subscription form for members without subscription
      this.editSelectedOfferId = null;
      this.editSubscription = {
        startDate: this.formatDate(new Date()),
        endDate: this.formatDate(this.addMonths(new Date(), 1)),
        status: Status.ACTIVE,
        montantPaye: 0,
        montantRestant: 0,
        idSubscription: null
      };
    }
  }

  // Close edit member modal
  closeEditMember(): void {
    this.showEditMember = false;
    this.editingMember = null;
  }

  // Add method to handle offer selection in edit form
  onEditOfferSelect(offerId: number): void {
    this.editSelectedOfferId = offerId;
    this.updateEditEndDateFromOffer();
  }

  // Add method to update end date based on selected offer in edit form
  updateEditEndDateFromOffer(): void {
    if (!this.editSelectedOfferId) return;
    
    const selectedOffer = this.availableOffers.find(offer => offer.idOffer === this.editSelectedOfferId);
    if (!selectedOffer) return;
    
    const startDate = new Date(this.editSubscription.startDate);
    let endDate = new Date(startDate);
    
    // Determine the end date based on duration
    switch(selectedOffer.duration) {
      case 'ONE_MONTH':
        endDate = this.addMonths(startDate, 1);
        break;
      case 'THREE_MONTHS':
        endDate = this.addMonths(startDate, 3);
        break;
      case 'SIX_MONTHS':
        endDate = this.addMonths(startDate, 6);
        break;
      case 'ONE_YEAR':
        endDate = this.addMonths(startDate, 12);
        break;
      // Sessions-based subscriptions default to 3 months
      case 'FOUR_SESSIONS':
      case 'SIX_SESSIONS':
      case 'EIGHT_SESSIONS':
        endDate = this.addMonths(startDate, 3);
        break;
    }
    
    this.editSubscription.endDate = this.formatDate(endDate);
    
    // Update payment amounts
    if (selectedOffer.price) {
      this.editSubscription.montantRestant = selectedOffer.price - this.editSubscription.montantPaye;
    }
  }

  // Add method to update remaining amount when paid amount changes in edit form
  updateEditRemainingAmount(): void {
    if (!this.editSelectedOfferId) return;
    
    const selectedOffer = this.availableOffers.find(offer => offer.idOffer === this.editSelectedOfferId);
    if (!selectedOffer || !selectedOffer.price) return;
    
    const total = selectedOffer.price;
    const paid = this.editSubscription.montantPaye || 0;
    
    this.editSubscription.montantRestant = Math.max(0, total - paid);
  }

  // Add method to get matching offers based on member's program type in edit form
  getMatchingOffersForEdit(): SubscriptionOffer[] {
    if (!this.editingMember?.programType) return this.availableOffers;
    return this.availableOffers.filter(
      offer => offer.type === this.editingMember!.programType
    );
  }

// Method to open the add subscription modal
addSubscriptionToMember(member: Member): void {
  this.memberForNewSubscription = member;
  this.showAddSubscriptionModal = true;
  
  // Reset subscription values
  this.selectedSubscriptionOfferId = null;
  this.newMemberSubscription = {
    startDate: this.formatDate(new Date()),
    endDate: this.formatDate(this.addMonths(new Date(), 1)),
    status: Status.ACTIVE,
    montantPaye: 0,
    montantRestant: 0
  };
  
  // Pre-select the first matching offer if available
  const matchingOffers = this.getMatchingOffersForMember(member);
  if (matchingOffers.length > 0 && matchingOffers[0].idOffer) {
    this.onSubscriptionOfferSelect(matchingOffers[0].idOffer);
  }
  
  // Close the view member modal
  this.showViewMember = false;
}

  // Method to close the add subscription modal
  closeAddSubscriptionModal(): void {
    this.showAddSubscriptionModal = false;
    this.memberForNewSubscription = null;
  }

  // Update the remaining amount for new subscription
  updateSubscriptionRemainingAmount(): void {
    if (!this.selectedSubscriptionOfferId) return;
    
    const selectedOffer = this.availableOffers.find(offer => offer.idOffer === this.selectedSubscriptionOfferId);
    if (!selectedOffer || !selectedOffer.price) return;
    
    const total = selectedOffer.price;
    const paid = this.newMemberSubscription.montantPaye || 0;
    
    this.newMemberSubscription.montantRestant = Math.max(0, total - paid);
  }

onSubscriptionOfferSelect(offerId: number) {
  this.selectedSubscriptionOfferId = offerId;
  const offer = this.availableOffers.find(o => o.idOffer === offerId);

  if (offer && this.newSubscription.startDate) {
    // Get start date
    const startDate = new Date(this.newSubscription.startDate);
    let endDate: Date;
    
    // Handle different duration types
    switch(offer.duration) {
      case 'FOUR_SESSIONS':
        endDate = this.addWeeks(startDate, 4);
        break;
      case 'SIX_SESSIONS':
        endDate = this.addWeeks(startDate, 6);
        break;
      case 'EIGHT_SESSIONS':
        endDate = this.addWeeks(startDate, 8);
        break;
      case 'ONE_MONTH':
        endDate = this.addMonths(startDate, 1);
        break;
      case 'THREE_MONTHS':
        endDate = this.addMonths(startDate, 3);
        break;
      case 'SIX_MONTHS':
        endDate = this.addMonths(startDate, 6);
        break;
      case 'ONE_YEAR':
        endDate = this.addMonths(startDate, 12);
        break;
      default:
        endDate = this.addMonths(startDate, 1); // Default to 1 month
        break;
    }
    
    this.newSubscription.endDate = this.formatDate(endDate);
  } else {
    this.newSubscription.endDate = ''; // reset if startDate missing
  }
}

  // Update end date based on selected offer for new subscription
  updateSubscriptionEndDateFromOffer(): void {
    if (!this.selectedSubscriptionOfferId) return;
    
    const selectedOffer = this.availableOffers.find(offer => offer.idOffer === this.selectedSubscriptionOfferId);
    if (!selectedOffer) return;
    
    const startDate = new Date(this.newMemberSubscription.startDate);
    let endDate = new Date(startDate);
    
    // Determine the end date based on duration
    switch(selectedOffer.duration) {
      case 'ONE_MONTH':
        endDate = this.addMonths(startDate, 1);
        break;
      case 'THREE_MONTHS':
        endDate = this.addMonths(startDate, 3);
        break;
      case 'SIX_MONTHS':
        endDate = this.addMonths(startDate, 6);
        break;
      case 'ONE_YEAR':
        endDate = this.addMonths(startDate, 12);
        break;
      case 'FOUR_SESSIONS':
        endDate = this.addWeeks(startDate, 4); // 1 session per week for 4 weeks
        break;
      case 'SIX_SESSIONS':
        endDate = this.addMonths(startDate, 3); 
        break;
      case 'EIGHT_SESSIONS':
        endDate = this.addWeeks(startDate, 4); // 2 sessions per week for 4 weeks
        break;
    }
    
    this.newMemberSubscription.endDate = this.formatDate(endDate);
    
    // Update payment amounts
    if (selectedOffer.price) {
      this.newMemberSubscription.montantRestant = selectedOffer.price;
    }
  }

  // Submit new subscription for existing member
  submitAddSubscription(): void {
    if (!this.memberForNewSubscription?.idMember || !this.selectedSubscriptionOfferId) {
      return;
    }
    
    // Validate payment amount
    const selectedOffer = this.availableOffers.find(offer => offer.idOffer === this.selectedSubscriptionOfferId);
    if (selectedOffer && this.newMemberSubscription.montantPaye > selectedOffer.price) {
      this.validationErrors['subscriptionMontantPaye'] = `Amount Paid cannot exceed the offer price of ${selectedOffer.price} DT.`;
      return;
    }
    
    // Clear validation errors
    this.validationErrors = {};
    
    // Format dates properly
    const formattedStartDate = this.formatDateForBackend(this.newMemberSubscription.startDate);
    const formattedEndDate = this.formatDateForBackend(this.newMemberSubscription.endDate);
    
    // Create a formatted subscription object
    const formattedSubscription = {
      startDate: formattedStartDate,
      endDate: formattedEndDate,
      status: this.newMemberSubscription.status,
      montantPaye: this.newMemberSubscription.montantPaye,
      montantRestant: this.newMemberSubscription.montantRestant
    };
    
    // Add subscription to the member
    this.subscriptionService.addSubscription(
      this.memberForNewSubscription.idMember, 
      this.selectedSubscriptionOfferId,
      this.newMemberSubscription.montantPaye
    ).subscribe({
      next: () => {
        this.showAddSubscriptionModal = false;
        this.showNotification = true;
        this.notificationMessage = `✅ New subscription added to ${this.memberForNewSubscription?.firstName} ${this.memberForNewSubscription?.lastName}!`;
        setTimeout(() => {
          this.showNotification = false;
          this.loadMembers(); // Reload members data
        }, 1500);
      },
      error: (err) => {
        console.error('Error adding subscription:', err);
        this.showNotification = true;
        this.notificationMessage = '❌ Failed to add subscription. Please try again!';
        setTimeout(() => (this.showNotification = false), 3000);
      }
    });
  }

 // Helper function to get matching offers for the member's program type
getMatchingOffersForMember(member: Member | null): SubscriptionOffer[] {
  if (!member?.programType) return this.availableOffers;
  return this.availableOffers.filter(
    offer => offer.type === member.programType
  );
}

// Get offers based on selected subscription program type
getSubscriptionTypeOffers(): SubscriptionOffer[] {
  return this.availableOffers.filter(offer => offer.type === this.newSubscriptionProgramType);
}

// Handle program type change in add subscription form
onSubscriptionProgramTypeChange(): void {
  // Reset selected offer when program type changes
  this.selectedSubscriptionOfferId = null;
  
  // Set the first offer of the new program type as selected if available
  const matchingOffers = this.getSubscriptionTypeOffers();
  if (matchingOffers.length > 0 && matchingOffers[0].idOffer) {
    this.onSubscriptionOfferSelect(matchingOffers[0].idOffer);
  }
}

// Helper method to complete the edit process
  private completeEditMember(member: Member, subscriptionError: boolean = false): void {
    // Update the member in the array
    const index = this.members.findIndex(m => m.idMember === member.idMember);
    if (index !== -1) {
      this.members[index] = member;
    }

    // Update the memberSubscriptions object to reflect subscription changes
    if (member.idMember && this.editSelectedOfferId) {
      const selectedOffer = this.availableOffers.find(offer => offer.idOffer === this.editSelectedOfferId);

      if (selectedOffer) {
        this.memberSubscriptions[member.idMember] = {
          idSubscription: this.editSubscription.idSubscription,
          offer: selectedOffer,
          startDate: this.editSubscription.startDate,
          endDate: this.editSubscription.endDate,
          status: this.editSubscription.status,
          montantPaye: this.editSubscription.montantPaye,
          montantRestant: this.editSubscription.montantRestant
        };
      }
    }

    // Reapply filters to update the UI
    this.applyFilters();
    this.showEditMember = false;
    this.showNotification = true;

    // Show appropriate notification message
    if (subscriptionError) {
      this.notificationMessage = `✏️ Member "${member.firstName} ${member.lastName}" updated, but subscription changes may not be complete!`;
    } else {
      this.notificationMessage = `✏️ Member "${member.firstName} ${member.lastName}" updated successfully!`;
    }

    // Hide the notification after a delay
    setTimeout(() => {
      this.showNotification = false;
    }, 1500);
  }

  // Open view member modal
  openViewMember(member: Member): void {
    if (!member.idMember) return;
    
    this.loadingMemberDetails = true;
    this.showViewMember = true;

    // Get detailed member info
    this.memberService.getMemberById(member.idMember).subscribe({
      next: (detailedMember) => {
        this.viewingMember = detailedMember;
        this.loadingMemberDetails = false;
        
        // Get member's subscriptions if needed
        if (detailedMember.idMember) {
          this.memberService.getSubscriptionsByMember(detailedMember.idMember).subscribe({
            next: (subscriptions) => {
              this.memberSubscriptions = subscriptions;
            },
            error: (err) => {
              console.error('Error loading subscriptions:', err);
            }
          });
        }
      },
      error: (err) => {
        console.error('Error loading member details:', err);
        this.loadingMemberDetails = false;
        this.showNotification = true;
        this.notificationMessage = '❌ Failed to load member details!';
        setTimeout(() => this.showNotification = false, 3000);
      }
    });
  }

  // Close view member modal
  closeViewMember(): void {
    this.showViewMember = false;
    this.viewingMember = null;
    this.memberSubscriptions = [];
     // Reload the member list to ensure the latest data
    this.loadMembers();

  }
  
// Get program emoji
getProgramEmoji(programType: string | undefined): string {
  if (!programType) return '👤';
  
  switch(programType.toLowerCase()) {
    case 'natation': return '🏊‍♂️';         // Swimming
    case 'courscollectifs': return '👯‍♀️';  // Group fitness classes
    case 'crossflex': return '🏋️‍♀️';      // CrossFlex
    case 'karate': return '🥋';            // Karate (martial arts uniform)
    case 'kickboxing': return '🥊';        // Boxing glove
    case 'gymnsatique': return '🤸‍♀️';     // Gymnastics
    case 'musculation': return '💪';       // Strength training
    default: return '👤';                  // Default person icon
  }
}

  // Get all subscriptions for a member
getMemberSubscriptions(memberId: number): any[] {
  if (!this.memberAllSubscriptions[memberId]) {
    return [];
  }
  return this.memberAllSubscriptions[memberId];
}

// Get all unique program types from a member's subscriptions
getMemberSubscriptionTypes(memberId: number): string[] {
  const subscriptions = this.getMemberSubscriptions(memberId);
  if (!subscriptions || subscriptions.length === 0) {
    return [];
  }
  
  // Extract unique program types from subscriptions
  const programTypes = subscriptions
    .map(sub => sub.offer?.type)
    .filter(type => !!type); // Filter out undefined/null
  
  // Remove duplicates
  return [...new Set(programTypes)];
}
}
