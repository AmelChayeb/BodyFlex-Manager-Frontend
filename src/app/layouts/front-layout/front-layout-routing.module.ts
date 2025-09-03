import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FrontAttendanceComponent } from '../../pages/front/attendance/front-attendance/front-attendance.component';
import { FrontDashboardComponent } from '../../pages/front/dashboard/front-dashboard/front-dashboard.component';
import { FrontMembersComponent } from '../../pages/front/members/front-members/front-members.component';
import { FrontStaffComponent } from '../../pages/front/staff/front-staff/front-staff.component';
import { FrontSubscriptionsComponent } from '../../pages/front/subscriptions/front-subscriptions/front-subscriptions.component';
import { FrontUsersComponent } from '../../pages/front/users/front-users/front-users.component';
import { FrontLayout } from './front-layout';

export const routes: Routes = [
  {
    path: '',
    component: FrontLayout,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: FrontDashboardComponent },
      { path: 'members', component: FrontMembersComponent },
      { path: 'subscriptions', component: FrontSubscriptionsComponent },
      { path: 'attendance', component: FrontAttendanceComponent },
      { path: 'staff', component: FrontStaffComponent },
      { path: 'users', component: FrontUsersComponent }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FrontLayoutRoutingModule {}
