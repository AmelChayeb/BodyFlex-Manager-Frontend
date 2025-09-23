import { User } from './User';

export interface Staff {
  idStaff?: number;
  firstName: string;
  lastName: string;
  position: string;  // Coach, Lifeguard, Receptionist
  salary?: number;   // Using number instead of Double for TypeScript
  phoneNumber?: string;
  user?: User;       // Reference to the associated User
}