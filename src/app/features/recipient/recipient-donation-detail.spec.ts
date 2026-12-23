import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { DonationStatus } from '../../core/models/enums';
import { DonationRequestService } from '../../core/services/donation-request.service';
import { DonationService } from '../../core/services/donation.service';
import { WaitlistService } from '../../core/services/phase4.services';
import { RecipientDonationDetailComponent } from './recipient-donation-detail.component';

describe('RecipientDonationDetailComponent', () => {
  it('enforces max requestedQuantity equal to remainingQuantity', () => {
    const donationSpy = jasmine.createSpyObj<DonationService>('DonationService', ['getById']);
    donationSpy.getById.and.returnValue(
      of({
        donationId: 'don-1',
        donorId: 'd-1',
        locationId: 'l-1',
        foodName: 'Vegetable Curry',
        category: 'PreparedMeals',
        dietType: 'Vegetarian',
        quantity: 20,
        reservedQuantity: 10,
        remainingQuantity: 10,
        unit: 'meals',
        preparedAt: '2026-12-16T10:00:00Z',
        safeUntil: '2026-12-16T14:00:00Z',
        pickupStart: '2026-12-16T11:00:00Z',
        pickupDeadline: '2026-12-16T13:30:00Z',
        status: DonationStatus.PartiallyReserved
      })
    );

    const requestSpy = jasmine.createSpyObj<DonationRequestService>('DonationRequestService', ['submit']);
    const waitlistSpy = jasmine.createSpyObj<WaitlistService>('WaitlistService', ['getMyEntry', 'join', 'leave']);
    waitlistSpy.getMyEntry.and.returnValue(throwError(() => ({ status: 404, message: 'Not found' })));

    const authSpy = jasmine.createSpyObj<AuthService>('AuthService', ['isPendingVerification']);
    authSpy.isPendingVerification.and.returnValue(false);

    TestBed.configureTestingModule({
      imports: [RecipientDonationDetailComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'don-1' } } } },
        { provide: DonationService, useValue: donationSpy },
        { provide: DonationRequestService, useValue: requestSpy },
        { provide: WaitlistService, useValue: waitlistSpy },
        { provide: AuthService, useValue: authSpy }
      ]
    });

    const fixture = TestBed.createComponent(RecipientDonationDetailComponent);
    fixture.detectChanges();
    const comp = fixture.componentInstance;

    comp.form.controls.requestedQuantity.setValue(15);
    expect(comp.form.invalid).toBeTrue();

    comp.form.controls.requestedQuantity.setValue(5);
    expect(comp.form.valid).toBeTrue();
  });
});
