import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import {
  ComplaintFeedbackService,
  ComplaintItem
} from '../../core/services/complaint-feedback.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-complaints-page',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    AlertBannerComponent,
    EmptyStateComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>Complaints & Incident Reports</h1>
        <p>Report quantity mismatches, quality issues, or pickup incidents for admin review.</p>
      </div>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />
    <app-alert-banner [message]="success()" type="success" (dismiss)="success.set(null)" />

    <form class="card form-card" [formGroup]="form" (ngSubmit)="submitComplaint()">
      <h2>Submit New Complaint</h2>
      <div class="form-grid">
        <div class="form-field">
          <label for="reqId">Donation Request ID (GUID)</label>
          <input id="reqId" type="text" formControlName="requestId" placeholder="Paste Request ID from your requests/pickups" />
          @if (form.controls.requestId.touched && form.controls.requestId.invalid) {
            <span class="field-error">Request ID is required.</span>
          }
        </div>
        <div class="form-field">
          <label for="cat">Category</label>
          <select id="cat" formControlName="category">
            <option value="QuantityMismatch">Quantity Mismatch</option>
            <option value="QualityIssue">Food Quality / Packaging Issue</option>
            <option value="NoShow">No-Show / Late Handover</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      <div class="form-field">
        <label for="desc">Description</label>
        <textarea id="desc" rows="3" formControlName="description" placeholder="Describe the issue clearly..."></textarea>
        @if (form.controls.description.touched && form.controls.description.invalid) {
          <span class="field-error">Description is required.</span>
        }
      </div>

      <div class="actions-row">
        <button type="submit" class="btn btn-primary" [disabled]="submitting()">
          {{ submitting() ? 'Submitting...' : 'Submit Complaint' }}
        </button>
      </div>
    </form>

    @if (loading()) {
      <app-loading-spinner message="Loading your complaints..." />
    } @else if (complaints().length === 0) {
      <app-empty-state title="No complaints submitted" description="Any incidents you report will appear here with admin resolution updates." />
    } @else {
      <div class="card table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Description</th>
              <th>Status</th>
              <th>Admin Resolution</th>
              <th>Submitted</th>
            </tr>
          </thead>
          <tbody>
            @for (c of complaints(); track c.complaintId) {
              <tr>
                <td><strong>{{ c.category }}</strong></td>
                <td>{{ c.description }}</td>
                <td>
                  <app-status-badge
                    [label]="c.status"
                    [tone]="c.status === 'Resolved' ? 'green' : c.status === 'Dismissed' ? 'gray' : 'amber'"
                  />
                </td>
                <td>{{ c.resolution || 'Pending admin review' }}</td>
                <td>{{ c.createdAt | date: 'short' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: [`
    .form-card { margin-bottom: 1.5rem; }
    .form-card h2 { margin: 0 0 1rem; font-size: 1.1rem; }
  `]
})
export class ComplaintsPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly complaintService = inject(ComplaintFeedbackService);

  protected readonly loading = signal(true);
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);
  protected readonly complaints = signal<ComplaintItem[]>([]);

  readonly form = this.fb.nonNullable.group({
    requestId: ['', [Validators.required]],
    category: ['QuantityMismatch', [Validators.required]],
    description: ['', [Validators.required]]
  });

  ngOnInit(): void {
    this.loadComplaints();
  }

  loadComplaints(): void {
    this.loading.set(true);
    this.complaintService.getMyComplaints(1, 50).subscribe({
      next: (res) => {
        this.complaints.set(res.items);
        this.loading.set(false);
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load complaints.');
        this.loading.set(false);
      }
    });
  }

  submitComplaint(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    this.success.set(null);

    const raw = this.form.getRawValue();
    this.complaintService
      .submitComplaint({
        requestId: raw.requestId.trim(),
        category: raw.category,
        description: raw.description.trim()
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.success.set('Complaint submitted for administrator review.');
          this.form.reset({ requestId: '', category: 'QuantityMismatch', description: '' });
          this.loadComplaints();
        },
        error: (err: NormalizedApiError) => {
          this.submitting.set(false);
          this.error.set(err?.message ?? 'Failed to submit complaint.');
        }
      });
  }
}