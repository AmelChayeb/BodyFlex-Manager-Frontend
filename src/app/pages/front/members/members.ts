import { Component, OnInit } from '@angular/core';
import { Member } from '../../../models/Member';
import { MemberService } from '../../../services/member/member';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProgramType } from '../../../models/ProgramType';
import { Location } from '@angular/common';

@Component({
  selector: 'app-members',
  imports: [CommonModule, FormsModule],
  templateUrl: './members.html',
  styleUrls: ['./members.css']
})
export class Members  implements OnInit {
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
    prix: undefined,
    reste: undefined,
    startDate: '',
    endDate: ''
  };
  showNotification = false;
  notificationMessage = '';

  programTypes = Object.values(ProgramType);
  loading = false;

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
}
