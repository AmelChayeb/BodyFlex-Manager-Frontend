import { Role } from './Role';

export interface User {
  idUser?: number;
  username: string;
  email: string;  
  password: string;
  role: Role;
  staff?: any;     
}
