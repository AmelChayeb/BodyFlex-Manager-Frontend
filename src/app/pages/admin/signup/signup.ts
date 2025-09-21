import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { UserService } from '../../../services/user/user';
import { User } from '../../../models/User';
import { Role } from '../../../models/Role';

@Component({
  selector: 'app-signup',
  templateUrl: './signup.html',
  styleUrls: ['./signup.css'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule, NgIf
  ]
})
export class Signup implements OnInit {
  signupForm!: FormGroup;
  loading = false;
  submitted = false;
  error = '';
  showPassword = false;
  showConfirmPassword = false;
  signupSuccess = false;
  
  // Make Role enum available to the template
  roles = Role;

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    this.signupForm = this.formBuilder.group({
      username: ['', [Validators.required, Validators.minLength(4)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
      role: [Role.ADMIN, Validators.required],
      email: ['', [Validators.email]],
      fullName: ['']
    }, {
      validator: this.mustMatch('password', 'confirmPassword')
    });
  }

  // Custom validator to check that two fields match
  mustMatch(controlName: string, matchingControlName: string) {
    return (formGroup: FormGroup) => {
      const control = formGroup.controls[controlName];
      const matchingControl = formGroup.controls[matchingControlName];

      if (matchingControl.errors && !matchingControl.errors['mustMatch']) {
        // return if another validator has already found an error on the matchingControl
        return;
      }

      // set error on matchingControl if validation fails
      if (control.value !== matchingControl.value) {
        matchingControl.setErrors({ mustMatch: true });
      } else {
        matchingControl.setErrors(null);
      }
    }
  }

  // Convenience getter for easy access to form fields
  get f() { return this.signupForm.controls; }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  onSubmit(): void {
    this.submitted = true;
    this.error = '';
    this.signupSuccess = false;

    // Stop here if form is invalid
    if (this.signupForm.invalid) {
      return;
    }

    this.loading = true;

    // Create the user object from form values
    const user: User = {
      username: this.f['username'].value,
      password: this.f['password'].value,
      role: this.f['role'].value,
      email: ''
    };

    // Add optional fields if they have values
    if (this.f['email'].value) {
      user.email = this.f['email'].value;
    }
    
    if (this.f['fullName'].value) {
      user.username = this.f['fullName'].value;
    }

    this.userService.signup(user)
      .subscribe({
        next: (response) => {
          // Show success notification
          this.signupSuccess = true;
          this.loading = false;
          
          // Redirect to login page after 2 seconds
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 2000);
        },
        error: (error: HttpErrorResponse) => {
          console.error('Signup error:', error);
          
          // Extract message from error response or use default message
          if (error.status === 409) {
            this.error = 'Username already exists. Please choose another one.';
          } else if (error.error?.message) {
            this.error = error.error.message;
          } else {
            this.error = 'Registration failed. Please try again later.';
          }
          
          this.loading = false;
        }
      });
  }
}