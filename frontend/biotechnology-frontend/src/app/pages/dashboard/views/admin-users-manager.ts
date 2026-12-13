import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import {
  CmsService,
  ManagedAdministrator,
} from '../../../core/services/cms.service';

@Component({
  selector: 'app-admin-users-manager',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <div class="page-head">
      <div>
        <h1>Administrator Accounts</h1>
        <p>Centre Director access: create staff administrators, toggle access, and reset temporary passwords.</p>
      </div>
      <button type="button" class="btn-primary" (click)="showCreateForm.set(!showCreateForm())">
        {{ showCreateForm() ? 'Close Form' : '+ Create Administrator' }}
      </button>
    </div>

    @if (feedback()) {
      <div class="alert success">{{ feedback() }}</div>
    }
    @if (error()) {
      <div class="alert error">{{ error() }}</div>
    }

    @if (showCreateForm()) {
      <section class="card form-panel">
        <h2>New Staff Administrator</h2>
        <form [formGroup]="createForm" (ngSubmit)="createAdmin()" class="form-grid">
          <label>
            First Name *
            <input type="text" formControlName="firstName" />
          </label>
          <label>
            Last Name *
            <input type="text" formControlName="lastName" />
          </label>
          <label>
            Email Address *
            <input type="email" formControlName="email" />
          </label>
          <label>
            Temporary Password (min 12 chars) *
            <input type="password" formControlName="password" />
          </label>
          <div class="full-row">
            <button type="submit" class="btn-primary" [disabled]="saving()">
              {{ saving() ? 'Creating...' : 'Create Administrator' }}
            </button>
          </div>
        </form>
      </section>
    }

    @if (loading()) {
      <div class="card empty">Loading administrator accounts...</div>
    } @else if (administrators().length === 0) {
      <div class="card empty">No staff administrator accounts created yet.</div>
    } @else {
      <div class="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Status</th>
              <th>Last Login</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (admin of administrators(); track admin.id) {
              <tr>
                <td>
                  <strong>{{ admin.first_name }} {{ admin.last_name }}</strong>
                  @if (admin.must_change_password) {
                    <span class="tag-warn">Must change password</span>
                  }
                </td>
                <td>{{ admin.email }}</td>
                <td>
                  <span class="status-pill" [class.active]="admin.is_active">
                    {{ admin.is_active ? 'Active' : 'Inactive' }}
                  </span>
                </td>
                <td>{{ admin.last_login_at ? (admin.last_login_at | date:'medium') : 'Never' }}</td>
                <td class="actions">
                  <button type="button" class="btn-secondary" (click)="toggleActive(admin)">
                    {{ admin.is_active ? 'Deactivate' : 'Activate' }}
                  </button>
                  <button type="button" class="btn-secondary" (click)="resetPassword(admin)">
                    Reset Password
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: [`
    .page-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      margin-bottom: 20px;
      flex-wrap: wrap;
    }
    .page-head h1 { margin: 0; font-size: 24px; }
    .page-head p { margin: 4px 0 0; color: var(--text-secondary); font-size: 13px; }
    .alert { padding: 12px 16px; border-radius: 8px; margin-bottom: 16px; font-size: 13px; }
    .alert.success { background: var(--forest-green-light); color: var(--forest-green); border: 1px solid var(--success-border); }
    .alert.error { background: var(--danger-bg); color: var(--danger-text); border: 1px solid var(--danger-border); }

    .form-panel { padding: 22px; margin-bottom: 22px; }
    .form-panel h2 { margin: 0 0 14px; font-size: 18px; }
    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }
    .full-row { grid-column: 1 / -1; display: flex; justify-content: flex-end; }
    label { display: flex; flex-direction: column; gap: 6px; font-size: 12px; font-weight: 600; color: var(--text-slate-700); }
    input { padding: 10px 12px; border: 1px solid var(--border-strong); border-radius: 8px; font-size: 13px; }

    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { padding: 14px 16px; text-align: left; border-bottom: 1px solid var(--border-color); }
    th { font-size: 11px; text-transform: uppercase; letter-spacing: .5px; color: var(--text-secondary); }

    .tag-warn {
      display: inline-block;
      margin-left: 8px;
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--warning-bg);
      color: var(--warning-text);
      font-size: 10px;
      font-weight: 700;
    }
    .status-pill {
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: var(--danger-bg);
      color: var(--danger-text);
    }
    .status-pill.active { background: var(--forest-green-light); color: var(--forest-green); }

    .actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .btn-secondary {
      padding: 6px 11px;
      border-radius: 6px;
      border: 1px solid var(--border-strong);
      background: var(--white);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .empty { padding: 28px; text-align: center; color: var(--text-secondary); }
    @media (max-width: 700px) { .form-grid { grid-template-columns: 1fr; } }
  `],
})
export class AdminUsersManager implements OnInit {
  private readonly cms = inject(CmsService);
  private readonly fb = inject(FormBuilder);

  readonly administrators = signal<ManagedAdministrator[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showCreateForm = signal(false);
  readonly error = signal('');
  readonly feedback = signal('');

  readonly createForm = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(12)]],
  });

  async ngOnInit(): Promise<void> {
    await this.loadAdmins();
  }

  async loadAdmins(): Promise<void> {
    this.loading.set(true);
    try {
      this.administrators.set(await this.cms.listAdministrators());
    } catch {
      this.error.set('Unable to load administrator accounts.');
    } finally {
      this.loading.set(false);
    }
  }

  async createAdmin(): Promise<void> {
    this.error.set('');
    this.feedback.set('');
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      this.error.set('Provide valid details and a password of at least 12 characters.');
      return;
    }

    this.saving.set(true);
    try {
      const raw = this.createForm.getRawValue();
      await this.cms.createAdministrator({
        firstName: raw.firstName.trim(),
        lastName: raw.lastName.trim(),
        email: raw.email.trim(),
        password: raw.password,
      });
      this.createForm.reset();
      this.showCreateForm.set(false);
      this.feedback.set('Administrator created. They must change their temporary password at login.');
      await this.loadAdmins();
    } catch (err: unknown) {
      const apiErr = err as { error?: { message?: string } };
      this.error.set(apiErr?.error?.message || 'Unable to create administrator.');
    } finally {
      this.saving.set(false);
    }
  }

  async toggleActive(admin: ManagedAdministrator): Promise<void> {
    this.error.set('');
    this.feedback.set('');
    try {
      await this.cms.updateAdministrator(admin.id, { isActive: !admin.is_active });
      this.feedback.set(`Account ${admin.is_active ? 'deactivated' : 'activated'}.`);
      await this.loadAdmins();
    } catch {
      this.error.set('Unable to update administrator status.');
    }
  }

  async resetPassword(admin: ManagedAdministrator): Promise<void> {
    const newPassword = prompt(
      `Enter a new temporary password (12+ characters) for ${admin.email}:`,
    );
    if (!newPassword) return;
    if (newPassword.length < 12) {
      this.error.set('Temporary password must be at least 12 characters.');
      return;
    }

    this.error.set('');
    this.feedback.set('');
    try {
      await this.cms.resetAdministratorPassword(admin.id, newPassword);
      this.feedback.set(`Password reset for ${admin.email}.`);
      await this.loadAdmins();
    } catch {
      this.error.set('Unable to reset administrator password.');
    }
  }
}
