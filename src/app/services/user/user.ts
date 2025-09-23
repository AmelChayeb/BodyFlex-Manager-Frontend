import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { User } from '../../models/User';

@Injectable({
  providedIn: 'root'
})
export class UserService {

 private baseUrl = '/api/users';

  constructor(private http: HttpClient) {}
  
  signup(user: User): Observable<User> {
  return this.http.post<User>(`${this.baseUrl}/signup`, user);
}


   login(username: string, password: string) {
    // Set responseType to text to avoid JSON parsing
    const options = { 
      responseType: 'text' as 'json',
      headers: new HttpHeaders({
        'Content-Type': 'application/json'
      })
    };
    
    return this.http.post(`${this.baseUrl}/login`, { username, password }, options)
      .pipe(
        map(response => {
          // Create a user object with the response text
          const user = { 
            username: username, 
            message: response,
            authenticated: true
          };
          return user;
        })
      );
  }

  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${this.baseUrl}/all`);
  }

  getUserById(id: number): Observable<User> {
    return this.http.get<User>(`${this.baseUrl}/${id}`);
  }

  addUser(user: User): Observable<User> {
    return this.http.post<User>(`${this.baseUrl}/add`, user);
  }

  updateUser(id: number, user: User): Observable<User> {
    return this.http.put<User>(`${this.baseUrl}/update/${id}`, user);
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/delete/${id}`);
  }
}
