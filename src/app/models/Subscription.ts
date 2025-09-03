import { Status } from './Status';
import { Member } from './Member';
import { Duration } from './Duration';

export interface Subscription {
  idSubscription?: number;
  type: string; 
  price: number;
  duration: Duration;
  status: Status;
  member?: Member;
}
