import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { StaffService } from '../../../services/staff/staff';
import { Staff } from '../../../models/Staff';

@Component({
  selector: 'app-staff',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './staff.html',
  styleUrl: './staff.css'
})
export class StaffComponenet implements OnInit {
  // Staff data
  staffList: (Staff & { expanded?: boolean })[] = [];
  filteredStaff: (Staff & { expanded?: boolean })[] = [];
  
  // State management
  loading = true;
  error = '';
  searchTerm = '';
  
  // Modal management
  showModal = false;
  isEditMode = false;
  staffForm!: FormGroup;
  saving = false;
  
  // Delete confirmation
  showDeleteConfirmation = false;
  staffToDelete: Staff | null = null;
  deleting = false;

  // Notification
  showNotification = false;
  notificationMessage = '';

  constructor(
    private staffService: StaffService,
    private formBuilder: FormBuilder
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadStaff();
  }

  initForm(): void {
    this.staffForm = this.formBuilder.group({
      idStaff: [null],
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      position: ['', [Validators.required]],
      salary: [null],
      phoneNumber: ['']
    });
  }

  loadStaff(): void {
    this.loading = true;
    this.error = '';
    
    this.staffService.getAllStaff().subscribe({
      next: (data) => {
        this.staffList = data.map(staff => ({...staff, expanded: false}));
        this.filteredStaff = [...this.staffList];
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load staff:', err);
        this.error = 'Failed to load staff members. Please try again.';
        this.loading = false;
      }
    });
  }

  filterStaff(): void {
    if (!this.searchTerm.trim()) {
      this.filteredStaff = [...this.staffList];
      return;
    }
    
    const term = this.searchTerm.toLowerCase().trim();
    this.filteredStaff = this.staffList.filter(staff => 
      staff.firstName.toLowerCase().includes(term) || 
      staff.lastName.toLowerCase().includes(term) ||
      staff.position.toLowerCase().includes(term) ||
      staff.salary?.toString().includes(term) ||
      staff.phoneNumber?.includes(term)
    );
  }

  openAddStaffModal(): void {
    this.isEditMode = false;
    this.staffForm.reset();
    this.showModal = true;
  }

  openEditStaffModal(staff: Staff): void {
    this.isEditMode = true;
    // Create a deep copy to avoid modifying the original data
    this.staffForm.patchValue({
      idStaff: staff.idStaff,
      firstName: staff.firstName,
      lastName: staff.lastName,
      position: staff.position,
      salary: staff.salary,
      phoneNumber: staff.phoneNumber
    });
    
    // Show notification before the modal appears
    this.showTemporaryNotification(`Editing ${staff.firstName} ${staff.lastName}'s details`, 2000);
    
    // Show the modal
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.staffForm.reset();
  }

  // Modified saveStaff to properly handle staff updates
  saveStaff(): void {
    if (this.staffForm.invalid) {
      // Mark all fields as touched to show validation errors
      Object.keys(this.staffForm.controls).forEach(key => {
        this.staffForm.get(key)?.markAsTouched();
      });
      return;
    }
    
    this.saving = true;
    const staffData: Staff = this.staffForm.value;

    console.log("Saving staff with data:", staffData); // Debug log
    
    if (this.isEditMode) {
      // Skip getting the latest data and just update with form data
      // This simplifies the process and reduces points of failure
      
      // Make sure we have a valid ID before updating
      if (!staffData.idStaff) {
        this.showTemporaryNotification("Error: Cannot update staff without an ID.", 5000);
        this.saving = false;
        return;
      }
      
      this.staffService.updateStaff(staffData).subscribe({
        next: (result) => {
          this.handleSuccessfulSave(result, true);
        },
        error: (err) => {
          console.error('Update staff error details:', err);
          
          // Log more details about the request
          console.log('Attempted to update staff with ID:', staffData.idStaff);
          console.log('Using endpoint:', `/api/staff/update-staff/${staffData.idStaff}`);
          console.log('Full staff data sent:', JSON.stringify(staffData));
          
          this.handleSaveError(err, staffData, true);
        }
      });
    } else {
      // Adding new staff
      this.staffService.addStaff(staffData).subscribe({
        next: (result) => {
          this.handleSuccessfulSave(result, false);
        },
        error: (err) => {
          this.handleSaveError(err, staffData, false);
        }
      });
    }
  }

  confirmDelete(staff: Staff): void {
    this.staffToDelete = staff;
    this.showDeleteConfirmation = true;
  }

  cancelDelete(): void {
    this.staffToDelete = null;
    this.showDeleteConfirmation = false;
  }

  deleteStaff(): void {
    if (!this.staffToDelete?.idStaff) return;
    
    const staffName = `${this.staffToDelete.firstName} ${this.staffToDelete.lastName}`;
    this.deleting = true;
    
    this.staffService.deleteStaff(this.staffToDelete.idStaff).subscribe({
      next: () => {
        this.deleting = false;
        this.showDeleteConfirmation = false;
        
        // Remove from local lists for better UX
        this.staffList = this.staffList.filter(s => s.idStaff !== this.staffToDelete?.idStaff);
        this.filterStaff(); // Re-apply filters
        
        // Show success notification
        this.showTemporaryNotification(`${staffName} has been removed from the team`);
      },
      error: (err) => {
        console.error('Failed to delete staff:', err);
        this.deleting = false;
        
        // Show error notification
        let errorMsg = `Failed to remove ${staffName}. `;
        if (err.status === 404) {
          errorMsg += "Staff member not found.";
        } else if (err.status === 403) {
          errorMsg += "You don't have permission to remove this staff member.";
        } else {
          errorMsg += "Please try again later.";
        }
        
        this.showTemporaryNotification(errorMsg, 5000);
      }
    });
  }

  // Helper methods
  getInitials(firstName: string, lastName: string): string {
    return (firstName.charAt(0) + lastName.charAt(0)).toUpperCase();
  }

  getRoleBadgeClass(role: string): string {
    const roleLower = role.toLowerCase();
    if (roleLower.includes('trainer')) return 'role-trainer';
    if (roleLower.includes('manager')) return 'role-manager';
    if (roleLower.includes('receptionist')) return 'role-receptionist';
    if (roleLower.includes('cleaning')) return 'role-cleaning';
    if (roleLower.includes('dietitian')) return 'role-dietitian';
    if (roleLower.includes('admin')) return 'role-administrator';
    return '';
  }

  getPositionClass(position: string): string {
    if (!position) return '';
    
    const positionLower = position.toLowerCase();
    if (positionLower.includes('trainer')) return 'trainer';
    if (positionLower.includes('coach')) return 'coach';
    if (positionLower.includes('manager') || positionLower.includes('admin')) return 'manager';
    if (positionLower.includes('receptionist') || positionLower.includes('front desk')) return 'receptionist';
    if (positionLower.includes('cleaning') || positionLower.includes('maintenance')) return 'cleaning';
    if (positionLower.includes('dietitian') || positionLower.includes('nutrition')) return 'dietitian';
    if (positionLower.includes('lifeguard')) return 'lifeguard';
    if (positionLower.includes('yoga')) return 'yoga';
    return '';
  }

  getPositionIcon(position: string): string {
    if (!position) return '👤';
    
    const positionLower = position.toLowerCase();
    if (positionLower.includes('trainer')) return '💪';
    if (positionLower.includes('coach')) return '🧘';
    if (positionLower.includes('manager') || positionLower.includes('admin')) return '👨‍💼';
    if (positionLower.includes('receptionist') || positionLower.includes('front desk')) return '👩‍💼';
    if (positionLower.includes('cleaning') || positionLower.includes('maintenance')) return '🧹';
    if (positionLower.includes('dietitian') || positionLower.includes('nutrition')) return '🥗';
    if (positionLower.includes('lifeguard')) return '🏊';
    if (positionLower.includes('yoga')) return '🧘‍♀️';
    return '👤';
  }
  
  showTemporaryNotification(message: string, duration: number = 3000): void {
    this.notificationMessage = message;
    this.showNotification = true;
    
    setTimeout(() => {
      this.showNotification = false;
    }, duration);
  }

  // Helper methods for saveStaff to make the code cleaner
  private handleSuccessfulSave(updatedStaff: Staff, isEdit: boolean): void {
    // Update the local staff list if editing
    if (isEdit) {
      const index = this.staffList.findIndex(s => s.idStaff === updatedStaff.idStaff);
      if (index !== -1) {
        this.staffList[index] = { ...updatedStaff, expanded: false };
      }
      this.filterStaff(); // Re-apply filters
    } else {
      // For a new staff, add to the list
      this.staffList.push({ ...updatedStaff, expanded: false });
      this.filterStaff();
    }
    
    this.saving = false;
    this.showModal = false;
    
    // Only reload all staff if adding new staff (more efficient)
    if (!isEdit) {
      this.loadStaff();
    }
    
    // Show success notification
    const message = isEdit 
      ? `${updatedStaff.firstName} ${updatedStaff.lastName}'s information has been updated`
      : `${updatedStaff.firstName} ${updatedStaff.lastName} has been added to the team`;
    this.showTemporaryNotification(message);
  }

  private handleSaveError(err: any, staffData: Staff, isEdit: boolean): void {
    console.error('Failed to save staff:', err);
    this.saving = false;
    
    // Show error notification with more specific details
    let errorMsg = isEdit ? 
      `Failed to update ${staffData.firstName} ${staffData.lastName}. ` :
      `Failed to add new staff member. `;
      
    if (err.status === 404) {
      errorMsg += "The API endpoint was not found. Please check the server configuration.";
    } else if (err.status === 400) {
      errorMsg += "Invalid data was submitted. Please check all fields.";
    } else {
      errorMsg += "Please try again later.";
    }
    
    this.showTemporaryNotification(errorMsg, 5000);
  }
}