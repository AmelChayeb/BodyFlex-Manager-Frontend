import { Routes } from '@angular/router';
import { FrontLayout } from './layouts/front-layout/front-layout';
import { Attendance } from './pages/front/attendance/attendance';
import { StaffComponenet } from './pages/front/staff/staff';
import { Users } from './pages/front/users/users';
import { Dashboard } from './pages/front/dashboard/dashboard';
import { Members } from './pages/front/members/members';
import { Susbscriptions } from './pages/front/susbscriptions/susbscriptions';
import { SubscriptionOfferList } from './pages/front/offers/subscription-offer-list/subscription-offer-list';
import { LoginComponent } from './pages/admin/login/login';
import { Signup } from './pages/admin/signup/signup';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
   { path: 'signup', component: Signup },
  {
    path: '',
    component: FrontLayout,
    children: [
      { path: 'dashboard', component: Dashboard },
      { path: 'members', component: Members },
      { path: 'subscriptions', component: Susbscriptions },
      { path: 'attendance', component: Attendance },
      { path: 'offers', component: SubscriptionOfferList },
      { path: 'staff', component: StaffComponenet },
      { path: 'users', component: Users },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },
  { path: '**', redirectTo: 'login' } 
];