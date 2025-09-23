import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FrontLayout } from './front-layout';
import { Dashboard } from '../../pages/front/dashboard/dashboard';
import { Members } from '../../pages/front/members/members';
import { Attendance } from '../../pages/front/attendance/attendance';
import { Users } from '../../pages/front/users/users';
import { StaffComponenet } from '../../pages/front/staff/staff';
import { Susbscriptions } from '../../pages/front/susbscriptions/susbscriptions';
import { SubscriptionOfferList } from '../../pages/front/offers/subscription-offer-list/subscription-offer-list';

export const routes: Routes = [
  {
    path: '',
    component: FrontLayout,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: Dashboard },
      { path: 'members', component: Members },
      { path: 'subscriptions', component: Susbscriptions },
      { path: 'attendance', component: Attendance },
      { path: 'offers', component: SubscriptionOfferList },
      { path: 'staff', component: StaffComponenet },
      { path: 'users', component: Users }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FrontLayoutRoutingModule {}
