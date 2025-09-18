import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { User } from '../../../models/User';
import { Role } from '../../../models/Role';
import { UserService } from '../../../services/user/user';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    HttpClientModule
  ],
  templateUrl: './login.html',
  styleUrl: './login.css'
})

export class Login implements OnInit {
  loginForm!: FormGroup;
  loading = false;
  submitted = false;
  error = '';
  showPassword = false;
  isAdmin = false;

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private userService: UserService
  ) {}

  ngOnInit() {
    // Initialize login form
    this.loginForm = this.formBuilder.group({
      username: ['', Validators.required],
      password: ['', Validators.required]
    });
  }

  // Convenience getter for form fields
  get f() { return this.loginForm.controls; }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  onSubmit() {
    this.submitted = true;

    // Stop if form is invalid
    if (this.loginForm.invalid) {
      return;
    }

    this.loading = true;
    
    const loginData: User = {
      username: this.f['username'].value,
      password: this.f['password'].value,
      role: Role.STAFF 
    };

    this.userService.login(loginData)
      .subscribe({
        next: (response) => {
          // Store user details in localStorage
          localStorage.setItem('currentUser', JSON.stringify(response));
          
          // Check user role and redirect accordingly
          const userRole = response.role;
          
          if (userRole === Role.ADMIN) {
            this.router.navigate(['/admin/dashboard']);
          } else if (userRole === Role.OWNER) {
            this.router.navigate(['/gym-owner/dashboard']);
          } else if (userRole === Role.STAFF) {
            this.router.navigate(['/staff/dashboard']);
          } else {
            this.error = 'Unauthorized role';
            this.loading = false;
          }
        },
        error: (error) => {
          this.error = error.error?.message || 'Invalid username or password';
          this.loading = false;
        }
      });
  }}