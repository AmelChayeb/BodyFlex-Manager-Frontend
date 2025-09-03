import { Component, OnInit } from '@angular/core';
import { Member } from '../../../models/Member';
import { MemberService } from '../../../services/member/member';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-members',
  imports: [CommonModule],
  templateUrl: './members.html',
  styleUrls: ['./members.css']
})
export class Members  implements OnInit {
  members: Member[] = [];
  filteredMembers: Member[] = [];
  selectedClass: string = 'all';
  searchTerm: string = '';

  constructor(private memberService: MemberService) {}

  ngOnInit(): void {
    this.loadMembers();
  }

  // Load all members from backend
  loadMembers(): void {
    this.memberService.getAllMembers().subscribe({
      next: (data) => {
        this.members = data;
        this.filteredMembers = data; // initially show all
      },
      error: (err) => {
        console.error('Error loading members:', err);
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
}
