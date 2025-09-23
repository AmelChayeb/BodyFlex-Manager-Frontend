import { Component, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';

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
  menuItems = [
    { title: 'Dashboard', path: '/dashboard', emoji: '📊' },
    { title: 'Members', path: '/members', emoji: '👥' },
    { title: 'Subscriptions', path: '/subscriptions', emoji: '💳' },
    { title: 'Attendance', path: '/attendance', emoji: '📆' },
    { title: 'Offers', path: '/offers', emoji: '🏷️' },
    { title: 'Staff', path: '/staff', emoji: '👨‍💼' },
    { title: 'Reports', path: '/reports', emoji: '📈' },
    { title: 'Users', path: '/users', emoji: '👤' }
  ];

  userName: string = 'Admin User';
  userRole: string = 'Gym Manager';

  constructor(private router: Router) {}

  ngOnInit(): void {
    // Get user information from localStorage if available
    const currentUser = localStorage.getItem('currentUser');
    if (currentUser) {
      try {
        const userData = JSON.parse(currentUser);
        this.userName = userData.username || 'Admin User';
        
        // Extract role from user data - handle different possible structures
        if (userData.role) {
          // If role is a string
          if (typeof userData.role === 'string') {
            this.userRole = userData.role;
          } 
          // If role is an object with name property
          else if (userData.role.name) {
            this.userRole = userData.role.name;
          }
        } 
        // Check if the response message contains role information
        else if (userData.message) {
          // Example: "Login successful! Welcome ADMIN" - extract "ADMIN"
          const rolePart = userData.message.split('Welcome ')[1];
          if (rolePart) {
            this.userRole = rolePart.trim();
          }
        }
      } catch (e) {
        console.error('Error parsing user data from localStorage', e);
      }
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
