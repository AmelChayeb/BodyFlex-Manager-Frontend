import { Role } from './Role';

export interface User {
  idUser?: number;
  username: string;
  password: string;
  role: Role;
}
