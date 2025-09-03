import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Susbscriptions } from './susbscriptions';

describe('Susbscriptions', () => {
  let component: Susbscriptions;
  let fixture: ComponentFixture<Susbscriptions>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Susbscriptions]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Susbscriptions);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
