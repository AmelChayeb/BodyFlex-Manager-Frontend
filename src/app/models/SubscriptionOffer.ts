import { Duration } from './Duration';

export interface SubscriptionOffer {
  idOffer?: number;
  type: string;
  price: number;
  duration: Duration;
   description?: string; // Added
  features?: string[]; 
}
