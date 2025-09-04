import { TestBed } from '@angular/core/testing';

import { SubscriptionOffer } from './subscription-offer';

describe('SubscriptionOffer', () => {
  let service: SubscriptionOffer;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SubscriptionOffer);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
