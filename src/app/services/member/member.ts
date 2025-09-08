import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { Member } from '../../models/Member';


@Injectable({
  providedIn: 'root'
})
export class MemberService {
  private baseUrl = '/api/member'; 

  constructor(private http: HttpClient) {}

  getAllMembers(): Observable<Member[]> {
  return this.http.get<Member[]>(`${this.baseUrl}/getall-members`);
}

  getMemberById(id: number): Observable<Member> {
    return this.http.get<Member>(`${this.baseUrl}/get-member-byId/${id}`);
  }

  addMember(member: Member): Observable<Member> {
    return this.http.post<Member>(`${this.baseUrl}/add-member`, member);
  }

  updateMember(member: Member): Observable<Member> {
    return this.http.put<Member>(`${this.baseUrl}/update-member`, member);
  }

  deleteMember(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/delete-member/${id}`);
  }
 // ----------------- Subscriptions -----------------

addSubscriptionToMember(memberId: number, offerId: number, montantPaye: number): Observable<Subscription> {
  return this.http.post<Subscription>(
    `${this.baseUrl}/${memberId}/add-subscription/${offerId}?montantPaye=${montantPaye}`,
    null
  );
}

  getSubscriptionsByMember(memberId: number): Observable<Subscription[]> {
    return this.http.get<Subscription[]>(`${this.baseUrl}/${memberId}/subscriptions`);
  }
}

