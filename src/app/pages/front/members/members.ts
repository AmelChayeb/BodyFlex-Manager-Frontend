import { Component, OnInit } from '@angular/core';
import { Member } from '../../../models/Member';
import { MemberService } from '../../../services/member/member';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProgramType } from '../../../models/ProgramType';
import { Location } from '@angular/common';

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

  constructor(private memberService: MemberService, private location: Location) {}

  ngOnInit(): void {
    this.loadMembers();
  }

  // Load all members from backend
  loadMembers(): void {
    this.loading = true;
    this.memberService.getAllMembers().subscribe({
      next: (data) => {
        this.members = data;
        this.filteredMembers = data; // initially show all
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading members:', err);
        this.loading = false;
      }
    });
  }

  // Filter by program type
  filterByClass(classType: string): void {
    this.selectedClass = classType;
    this.applyFilters();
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

  submitAddMember(): void {
    if (!this.newMember.firstName || !this.newMember.lastName) return;
    this.memberService.addMember(this.newMember).subscribe({
      next: (member) => {
        this.showAddMember = false;
        this.showNotification = true;
        this.notificationMessage = `🎉 Member "${member.firstName} ${member.lastName}" added!`;
        setTimeout(() => {
          this.showNotification = false;
          location.reload(); // Reload the whole page
        }, 1500);
      },
      error: () => {
        this.showNotification = true;
        this.notificationMessage = '❌ Failed to add member. Please try again!';
        setTimeout(() => this.showNotification = false, 3000);
      }
    });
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
  }

  // Close edit member modal
  closeEditMember(): void {
    this.showEditMember = false;
    this.editingMember = null;
  }

  // Submit edit member form
  submitEditMember(): void {
    if (!this.editingMember || !this.editingMember.firstName || !this.editingMember.lastName) return;
    
    this.memberService.updateMember(this.editingMember).subscribe({
      next: (member) => {
        // Update the member in the array
        const index = this.members.findIndex(m => m.idMember === member.idMember);
        if (index !== -1) {
          this.members[index] = member;
        }
        this.applyFilters();
        this.showEditMember = false;
        this.showNotification = true;
        this.notificationMessage = `✏️ Member "${member.firstName} ${member.lastName}" updated successfully!`;
        setTimeout(() => {
          this.showNotification = false;
          location.reload();
        }, 1500);
      },
      error: () => {
        this.showNotification = true;
        this.notificationMessage = '❌ Failed to update member. Please try again!';
        setTimeout(() => this.showNotification = false, 3000);
      }
    });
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
  }
  
  // Get program emoji
  getProgramEmoji(programType: string | undefined): string {
    if (!programType) return '👤';
    
    switch(programType.toLowerCase()) {
      case 'natation':
      case 'swimming': return '🏊';
      case 'yoga': return '🧘';
      case 'crossfit': return '🏋️';
      case 'bodybuilding': return '💪';
      case 'cardio': return '🏃';
      case 'spinning': return '🚴';
      case 'pilates': return '🤸';
      default: return '👤';
    }
  }
}
