import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Subscription } from '../../models/Subscription';
@Injectable({
  providedIn: 'root'
})
export class SubscriptionService {

  private baseUrl = '/api/subscriptions';

  constructor(private http: HttpClient) {}

  // Get all subscriptions
  getAllSubscriptions(): Observable<Subscription[]> {
    return this.http.get<Subscription[]>(`${this.baseUrl}/getall-subscriptions`);
  }

  // Add a subscription to a member using an offer
  addSubscription(memberId: number, offerId: number, montantPaye: number): Observable<Subscription> {
  return this.http.post<Subscription>(
    `${this.baseUrl}/add/${memberId}/${offerId}?montantPaye=${montantPaye}`,
    null
  );
}
  // Update subscription
  updateSubscription(subscription: Subscription): Observable<Subscription> {
    return this.http.put<Subscription>(`${this.baseUrl}/update`, subscription);
  }

  // Delete subscription
  deleteSubscription(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/delete/${id}`);
  }
}
