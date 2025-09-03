
import { Component, ElementRef, OnInit, HostListener } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { NgbCollapseModule } from '@ng-bootstrap/ng-bootstrap';

// Define ROUTES here if it doesn't exist in sidebar component
const ROUTES = [
  { path: '/dashboard', title: 'Dashboard' },
  { path: '/members', title: 'Members' },
  { path: '/subscriptions', title: 'Subscriptions' },
  { path: '/attendance', title: 'Attendance' },
  { path: '/staff', title: 'Staff' },
  { path: '/users', title: 'Users' }
];
@Component({
  selector: 'app-navbar',standalone: true,
  imports: [CommonModule, RouterModule, NgbCollapseModule],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css'
})
export class Navbar  implements OnInit {
  public focus: boolean = false;
  public notificationsOpen: boolean = false;
  public userMenuOpen: boolean = false;
  public listTitles!: any[];
  public location: Location;
  
  constructor(location: Location, private element: ElementRef, private router: Router) {
    this.location = location;
  }

  ngOnInit() {
    this.listTitles = ROUTES.filter(listTitle => listTitle);
  }
  
  getTitle(){
    var titlee = this.location.prepareExternalUrl(this.location.path());
    if(titlee.charAt(0) === '#'){
        titlee = titlee.slice(1);
    }

    for(var item = 0; item < this.listTitles.length; item++){
        if(this.listTitles[item].path === titlee){
            return this.listTitles[item].title;
        }
    }
    return 'Dashboard';
  }

  toggleNotifications() {
    this.notificationsOpen = !this.notificationsOpen;
    if (this.notificationsOpen) {
      this.userMenuOpen = false;
    }
  }

  toggleUserMenu() {
    this.userMenuOpen = !this.userMenuOpen;
    if (this.userMenuOpen) {
      this.notificationsOpen = false;
    }
  }

  @HostListener('document:click', ['$event'])
  onClick(event: MouseEvent) {
    if (!this.element.nativeElement.contains(event.target)) {
      this.notificationsOpen = false;
      this.userMenuOpen = false;
    }
  }
}