import { Component, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Role } from '../../models/Role';

interface MenuItem {
  title: string;
  path: string;
  emoji: string;
  roles: Role[]; // which roles can see this item
}

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.html',
  styleUrls: ['./sidebar.css'],
  standalone: true,
  imports: [
    CommonModule,
    RouterModule
  ]
})
export class SidebarComponent implements OnInit {
  // Define all menu items with their allowed roles
  allMenuItems: MenuItem[] = [
    { title: 'Dashboard', path: '/dashboard', emoji: '📊', roles: [Role.ADMIN, Role.OWNER, Role.STAFF] },
    { title: 'Members', path: '/members', emoji: '👥', roles: [Role.ADMIN, Role.OWNER, Role.STAFF] },
    { title: 'Subscriptions', path: '/subscriptions', emoji: '💳', roles: [Role.ADMIN, Role.OWNER] },
    { title: 'Attendance', path: '/attendance', emoji: '📆', roles: [Role.ADMIN, Role.OWNER, Role.STAFF] },
    { title: 'Offers', path: '/offers', emoji: '🎁', roles: [Role.ADMIN, Role.OWNER, Role.STAFF] },
    { title: 'Staff', path: '/staff', emoji: '👨‍💼', roles: [Role.ADMIN, Role.OWNER] },
    { title: 'Reports', path: '/reports', emoji: '📈', roles: [Role.ADMIN, Role.OWNER] },
    { title: 'Users', path: '/users', emoji: '👤', roles: [Role.ADMIN] }
  ];

  // This will hold the filtered menu items based on user role
  menuItems: MenuItem[] = [];
  
  userName: string = 'Admin User';
  userRole: Role = Role.STAFF;

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.loadUserInfo();
    this.filterMenuItems();
  }

  loadUserInfo(): void {
    // Get user information from localStorage if available
    const currentUser = localStorage.getItem('currentUser');
    if (currentUser) {
      try {
        const userData = JSON.parse(currentUser);
        this.userName = userData.username || 'User';
        
        // Extract role from user data - handle different possible structures
        if (userData.role) {
          // If role is a string
          if (typeof userData.role === 'string') {
            this.userRole = userData.role as Role;
          } 
          // If role is an object with name property
          else if (userData.role.name) {
            this.userRole = userData.role.name as Role;
          }
        } 
        // Check if the response message contains role information
        else if (userData.message) {
          // Example: "Login successful! Welcome ADMIN" - extract "ADMIN"
          const rolePart = userData.message.split('Welcome ')[1];
          if (rolePart) {
            this.userRole = rolePart.trim() as Role;
          }
        }
      } catch (e) {
        console.error('Error parsing user data from localStorage', e);
      }
    }
  }

  filterMenuItems(): void {
    // Filter menu items based on user role
    this.menuItems = this.allMenuItems.filter(item => 
      item.roles.includes(this.userRole)
    );
  }

  getRoleBadgeClass(): string {
    switch (this.userRole) {
      case Role.ADMIN: return 'role-admin';
      case Role.OWNER: return 'role-owner';
      case Role.STAFF: return 'role-staff';
      default: return '';
    }
  }

  logout(): void {
    // Clear all user data from localStorage
    localStorage.removeItem('currentUser');
    
    // Additional items to clear if you have them
    localStorage.removeItem('token');
    localStorage.removeItem('userData');
    
    // Navigate to login page
    this.router.navigate(['/login']);
  }
}
