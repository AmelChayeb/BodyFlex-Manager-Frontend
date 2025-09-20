import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { UserService } from '../../../services/user/user';

@Component({
  selector: 'app-login',
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule
  ]
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  loading = false;
  submitted = false;
  error = '';
  showPassword = false;
  loginSuccess = false;

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    // Initialize the login form
    this.loginForm = this.formBuilder.group({
      username: ['', Validators.required],
      password: ['', Validators.required]
    });

    // Clear any stored user data on login page visit (optional)
    localStorage.removeItem('currentUser');
  }

  // Convenience getter for easy access to form fields
  get f() { return this.loginForm.controls; }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    this.submitted = true;
    this.error = '';
    this.loginSuccess = false;

    // Stop here if form is invalid
    if (this.loginForm.invalid) {
      return;
    }

    this.loading = true;

    const username = this.f['username'].value;
    const password = this.f['password'].value;

    this.userService.login(username, password)
      .subscribe({
        next: (user) => {
          // Show success notification
          this.loginSuccess = true;
          
          // Store user details in localStorage
          localStorage.setItem('currentUser', JSON.stringify(user));
          
          // Delay redirect slightly to show success message
          setTimeout(() => {
            // Navigate to dashboard
            this.router.navigate(['/dashboard']);
          }, 1000);
        },
        error: (error: HttpErrorResponse) => {
          console.error('Login error:', error);
          
          if (error.status === 401) {
            this.error = 'Invalid username or password. Please check your credentials and try again.';
          } else if (error.error && typeof error.error === 'string') {
            this.error = error.error;
          } else if (error.error?.message) {
            this.error = error.error.message;
          } else {
            this.error = 'Login failed. Please try again later.';
          }
          
          this.loading = false;
        },
        complete: () => {
          this.loading = false;
        }
      });
  }

  forgotPassword(): void {
    this.router.navigate(['/forgot-password']);
  }
}