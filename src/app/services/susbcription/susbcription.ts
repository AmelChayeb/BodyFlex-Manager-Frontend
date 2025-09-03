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

  getAllSubscriptions(): Observable<Subscription[]> {
    return this.http.get<Subscription[]>(`${this.baseUrl}/all`);
  }

  addSubscription(subscription: Subscription, memberId: number): Observable<Subscription> {
    return this.http.post<Subscription>(`${this.baseUrl}/add/${memberId}`, subscription);
  }

  updateSubscription(subscription: Subscription): Observable<Subscription> {
    return this.http.put<Subscription>(`${this.baseUrl}/update/${subscription.idSubscription}`, subscription);
  }

  deleteSubscription(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/delete/${id}`);
  }
}
