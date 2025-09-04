import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { SubscriptionOffer } from '../../models/SubscriptionOffer';

@Injectable({
  providedIn: 'root'
})
export class SubscriptionOfferService {
   private baseUrl = '/api/subscriptionoffer'; 
  constructor(private http: HttpClient) {}

  // ➕ Add offer
  addOffer(offer: SubscriptionOffer): Observable<SubscriptionOffer> {
    return this.http.post<SubscriptionOffer>(`${this.baseUrl}/add-offer`, offer);
  }

  // ✏️ Update offer
  updateOffer(offer: SubscriptionOffer): Observable<SubscriptionOffer> {
    return this.http.put<SubscriptionOffer>(`${this.baseUrl}/update-offer`, offer);
  }

  // ❌ Delete offer
  deleteOffer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/delete/${id}`);
  }

  // 📋 Get all offers
  getAllOffers(): Observable<SubscriptionOffer[]> {
    return this.http.get<SubscriptionOffer[]>(`${this.baseUrl}/getall-offers`);
  }
}

