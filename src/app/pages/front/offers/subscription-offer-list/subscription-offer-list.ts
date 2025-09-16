import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Duration } from '../../../../models/Duration';
import { Location } from '@angular/common';
import { ProgramType } from '../../../../models/ProgramType';
import { SubscriptionOffer as OfferModel } from '../../../../models/SubscriptionOffer';
import { SubscriptionOfferService  } from '../../../../services/offers/subscription-offer';

@Component({
  selector: 'app-subscription-offer-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './subscription-offer-list.html',
  styleUrls: ['./subscription-offer-list.css']
})
export class SubscriptionOfferList implements OnInit {
  offers: OfferModel[] = [];
  filteredOffers: OfferModel[] = [];
  selectedCategory: string = 'all';
  searchTerm: string = '';
  categories = ['all', ...Object.values(ProgramType)];
  loading = false;
  showNotification = false;
  notificationMessage = '';
  
  // Add form related properties
  showAddOffer = false;
  programTypes = Object.values(ProgramType);
  durationTypes = Object.values(Duration);
  newOffer: OfferModel = {
    type: ProgramType.MUSCULATION,
    price: 0,
    duration: Duration.ONE_MONTH,
    description: '',
    features: []
  };

  // Add edit related properties
  showEditOffer = false;
  editingOffer: OfferModel | null = null;
  
  constructor(private offerService: SubscriptionOfferService, private location: Location) {}

  ngOnInit(): void {
    this.loadOffers();
  }
  
  // Load all offers from backend
  loadOffers(): void {
    this.loading = true;
    this.offerService.getAllOffers().subscribe(
      (data: OfferModel[]) => {
        this.offers = data;
        this.filteredOffers = this.offers; 
        this.loading = false;
      },
      (err: any) => {
        console.error('Error loading offers:', err);
        this.loading = false;
        this.showNotification = true;
        this.notificationMessage = '❌ Failed to load subscription offers!';
        setTimeout(() => this.showNotification = false, 3000);
      }
    );
  }
  
  // Get readable duration
  getDurationText(duration: Duration): string {
    switch(duration) {
      case Duration.ONE_MONTH: return '1 Month';
      case Duration.THREE_MONTHS: return '3 Months';
      case Duration.FOUR_SESSIONS: return '4 Sessions';
      case Duration.SIX_SESSIONS: return '6 Sessions';
      case Duration.EIGHT_SESSIONS: return '8 Sessions';
      case Duration.SIX_MONTHS: return '6 Months';
      case Duration.ONE_YEAR: return '1 Year';
      default: return 'Unknown';
    }
  }
  
  // Filter by category
  filterByCategory(category: string): void {
    this.selectedCategory = category;
    this.applyFilters();
  }
  
  // Search filter
  onSearch(event: Event): void {
    this.searchTerm = (event.target as HTMLInputElement).value.toLowerCase();
    this.applyFilters();
  }
  
  // Apply filters
  private applyFilters(): void {
    this.filteredOffers = this.offers.filter(offer => {
      const matchesSearch =
        offer.type?.toLowerCase().includes(this.searchTerm) ||
        offer.description?.toLowerCase().includes(this.searchTerm);
        
      const matchesCategory =
        this.selectedCategory === 'all' ||
        offer.type?.toLowerCase() === this.selectedCategory;
        
      return matchesSearch && matchesCategory;
    });
  }
  
// Get emoji for category
getCategoryEmoji(category: string): string {
  switch(category) {
    case ProgramType.NATATION: return '🏊‍♂️'; // Swimming
    case ProgramType.COURSCOLLECTIFS: return '👯‍♀️'; // Group fitness
    case ProgramType.CROSSFLEX: return '🏋️‍♀️'; // CrossFlex
    case ProgramType.KARATE: return '🥋'; // Karate (martial arts uniform)
    case ProgramType.KICKBOXING: return '🥊'; // Boxing glove
    case ProgramType.GYMNSATIQUE: return '🤸‍♀️'; // Person doing gymnastics/cartwheel
    case ProgramType.MUSCULATION: return '💪'; // Flexed bicep for strength training
    default: return '🏆'; // Trophy as default
  }
}
  
  deleteOffer(offer: OfferModel): void {
    if (!offer.idOffer) return;
    
    this.offerService.deleteOffer(offer.idOffer).subscribe({
      next: () => {
        this.showNotification = true;
        this.notificationMessage = `🗑️ Offer "${offer.type}" (${this.getDurationText(offer.duration)}) deleted successfully!`;
        setTimeout(() => {
          this.showNotification = false;
          location.reload(); // Same reload behavior as in members component
        }, 1500);
      },
      error: () => {
        this.showNotification = true;
        this.notificationMessage = '❌ Failed to delete offer. Please try again!';
        setTimeout(() => this.showNotification = false, 3000);
      }
    });
  }
  
  // Open add offer modal
  openAddOffer(): void {
    this.showAddOffer = true;
    this.newOffer = {
      type: ProgramType.MUSCULATION,
      price: 0,
      duration: Duration.ONE_MONTH,
      description: '',
      features: ['']
    };
  }

  // Close add offer modal
  closeAddOffer(): void {
    this.showAddOffer = false;
  }

  // Add feature to offer
  addFeature(): void {
    if (!this.newOffer.features) {
      this.newOffer.features = [];
    }
    this.newOffer.features.push('');
  }

  // Remove feature from offer
  removeFeature(index: number): void {
    if (this.newOffer.features && this.newOffer.features.length > 1) {
      this.newOffer.features.splice(index, 1);
    }
  }

  // Submit new offer
  submitAddOffer(): void {
    if (!this.newOffer.type || !this.newOffer.price) return;
    
    // Remove any empty features
    if (this.newOffer.features) {
      this.newOffer.features = this.newOffer.features.filter(f => f.trim() !== '');
    }
    
    this.offerService.addOffer(this.newOffer).subscribe({
      next: (offer) => {
        this.offers.push(offer);
        this.applyFilters();
        this.showAddOffer = false;
        this.showNotification = true;
        this.notificationMessage = `✨ New ${offer.type} offer added successfully!`;
        setTimeout(() => {
          this.showNotification = false;
          location.reload();
        }, 1500);
      },
      error: () => {
        this.showNotification = true;
        this.notificationMessage = '❌ Failed to add offer. Please try again!';
        setTimeout(() => this.showNotification = false, 3000);
      }
    });
  }

  // Open edit offer modal
  openEditOffer(offer: OfferModel): void {
    this.showEditOffer = true;
    // Create a deep copy to avoid modifying the original directly
    this.editingOffer = {
      idOffer: offer.idOffer,
      type: offer.type,
      price: offer.price,
      duration: offer.duration,
      description: offer.description || '',
      features: offer.features ? [...offer.features] : []
    };
    
    // Ensure features is an array
    if (!this.editingOffer.features) {
      this.editingOffer.features = [''];
    } else if (this.editingOffer.features.length === 0) {
      this.editingOffer.features = [''];
    }
  }

  // Close edit offer modal
  closeEditOffer(): void {
    this.showEditOffer = false;
    this.editingOffer = null;
  }

  // Add feature to editing offer
  addEditFeature(): void {
    if (!this.editingOffer!.features) {
      this.editingOffer!.features = [];
    }
    this.editingOffer!.features.push('');
  }

  // Remove feature from editing offer
  removeEditFeature(index: number): void {
    if (this.editingOffer!.features && this.editingOffer!.features.length > 1) {
      this.editingOffer!.features.splice(index, 1);
    }
  }

  // Submit edit offer form
  submitEditOffer(): void {
    if (!this.editingOffer || !this.editingOffer.type || !this.editingOffer.price) return;
    
    // Remove any empty features
    if (this.editingOffer.features) {
      this.editingOffer.features = this.editingOffer.features.filter(f => f.trim() !== '');
    }
    
    this.offerService.updateOffer(this.editingOffer).subscribe({
      next: (offer) => {
        // Update the offer in the array
        const index = this.offers.findIndex(o => o.idOffer === offer.idOffer);
        if (index !== -1) {
          this.offers[index] = offer;
        }
        this.applyFilters();
        this.showEditOffer = false;
        this.showNotification = true;
        this.notificationMessage = `✏️ Offer "${offer.type}" updated successfully!`;
        setTimeout(() => {
          this.showNotification = false;
          location.reload();
        }, 1500);
      },
      error: () => {
        this.showNotification = true;
        this.notificationMessage = '❌ Failed to update offer. Please try again!';
        setTimeout(() => this.showNotification = false, 3000);
      }
    });
  }
}