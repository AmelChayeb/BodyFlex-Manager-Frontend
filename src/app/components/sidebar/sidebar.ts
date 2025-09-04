import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { RouterModule } from '@angular/router';
import { NgbCollapseModule, NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    RouterModule, 
    CommonModule, 
    NgbCollapseModule,
    NgbDropdownModule 
  ],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css'
})
export class Sidebar implements OnInit {
  @Output() collapsedChange = new EventEmitter<boolean>();
  public isCollapsed = false;
  public menuItems: any[];

  constructor() {
    this.menuItems = [
  { title: 'Dashboard', path: '/dashboard', icon: 'ni ni-tv-2', emoji: '📊', class: '' },
  { title: 'Members', path: '/members', icon: 'ni ni-single-02', emoji: '👤', class: '' },
  { title: 'Subscriptions', path: '/subscriptions', icon: 'ni ni-credit-card', emoji: '💳', class: '' },
  { title: 'Attendance', path: '/attendance', icon: 'ni ni-calendar-grid-58', emoji: '📅', class: '' },
  { title: 'Subscription Offers', path: '/offers', icon: 'ni ni-tag', emoji: '🎁', class: '' }, 
  { title: 'Staff', path: '/staff', icon: 'ni ni-circle-08', emoji: '👥', class: '' },
  { title: 'Users', path: '/users', icon: 'ni ni-badge', emoji: '🔑', class: '' }
];
  }

  ngOnInit() {// Animation delay for sidebar items
    setTimeout(() => {
      document.querySelectorAll('.nav-item').forEach((item, index) => {
        (item as HTMLElement).style.setProperty('--delay', `${index * 0.1}s`);
      });
    }, 100);
  }
   toggleCollapse() {
    this.isCollapsed = !this.isCollapsed;
    this.collapsedChange.emit(this.isCollapsed);
  }
}
