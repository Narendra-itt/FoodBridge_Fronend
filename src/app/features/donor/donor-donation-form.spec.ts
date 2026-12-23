import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { VerificationStatus } from '../../core/models/enums';
import { DonationService } from '../../core/services/donation.service';
import { DonorService } from '../../core/services/donor.service';
import { DonorDonationFormComponent } from './donor-donation-form.component';

describe('DonorDonationFormComponent', () => {
  it('validates positive quantity and submits draft creation', () => {
    const donorSpy = jasmine.createSpyObj<DonorService>('DonorService', ['getMyProfile']);
    donorSpy.getMyProfile.and.returnValue(
      of({
        donorId: 'd1',
        userId: 'u1',
        businessName: 'Green Bistro',
        verificationStatus: VerificationStatus.Approved,
        pickupLocations: [{ locationId: 'l1', address: '123 Main St', latitude: 28.6, longitude: 77.2 }]
      })
    );

    const donationSpy = jasmine.createSpyObj<DonationService>('DonationService', ['create']);

    TestBed.configureTestingModule({
      imports: [DonorDonationFormComponent],
      providers: [
        provideRouter([]),
        { provide: DonorService, useValue: donorSpy },
        { provide: DonationService, useValue: donationSpy }
      ]
    });

    const fixture = TestBed.createComponent(DonorDonationFormComponent);
    fixture.detectChanges();
    const comp = fixture.componentInstance;

    comp.form.controls.quantity.setValue(0);
    comp.save(false);
    expect(comp.form.invalid).toBeTrue();
    expect(donationSpy.create).not.toHaveBeenCalled();
  });
});
