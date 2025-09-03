import { TestBed } from '@angular/core/testing';

import { Susbcription } from './susbcription';

describe('Susbcription', () => {
  let service: Susbcription;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Susbcription);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
