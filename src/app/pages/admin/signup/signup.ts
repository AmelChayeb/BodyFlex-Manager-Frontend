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

  if (this.signupForm.invalid) {
    return;
  }

  this.loading = true;

  // Build User object that matches backend
  const newUser: User = {
    username: this.f['username'].value,
    email: this.f['email'].value,
    password: this.f['password'].value,
    role: this.f['role'].value
  };

  this.userService.signup(newUser).subscribe({
    next: () => {
      this.signupSuccess = true;
      this.loading = false;

      // Redirect after success
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 2000);
    },
    error: (error: HttpErrorResponse) => {
      console.error('Signup error:', error);

      if (error.status === 409) {
        this.error = 'Username or email already exists. Please choose another one.';
      } else if (error.error && typeof error.error === 'string') {
        this.error = error.error;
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