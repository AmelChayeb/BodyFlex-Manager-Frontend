import { Status } from './Status';
import { Member } from './Member';
import { SubscriptionOffer } from './SubscriptionOffer';
export interface Subscription {
  idSubscription?: number;
  member?: Member;              // the member this subscription belongs to
  offer?: SubscriptionOffer;    // the chosen subscription offer
  startDate?: string;           // ISO string from backend
  endDate?: string;             // ISO string from backend
  status?: Status;
  montantPaye?: number;     // amount already paid
  montantRestant?: number;  // amount remaining
}
