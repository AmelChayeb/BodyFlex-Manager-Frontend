import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubscriptionOfferList } from './subscription-offer-list';

describe('SubscriptionOfferList', () => {
  let component: SubscriptionOfferList;
  let fixture: ComponentFixture<SubscriptionOfferList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubscriptionOfferList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubscriptionOfferList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
