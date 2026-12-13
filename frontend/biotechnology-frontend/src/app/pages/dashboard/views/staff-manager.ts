import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import {
  CmsService,
  Department,
  StaffMember,
} from '../../../core/services/cms.service';
import { resolveMediaUrl } from '../../../core/services/media-url';

@Component({
  selector: 'app-staff-manager',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="page-head">
      <div>
        <h1>Staff &amp; Researchers</h1>
        <p>Add, edit, publish, or remove staff profiles displayed on the public website.</p>
      </div>
      <button type="button" class="btn-primary" (click)="openCreateForm()">
        + Add Staff Member
      </button>
    </div>

    @if (feedback()) {
      <div class="alert success">{{ feedback() }}</div>
    }
    @if (error()) {
      <div class="alert error">{{ error() }}</div>
    }

    @if (showForm()) {
      <section class="card form-panel">
        <div class="form-panel-header">
          <h2>{{ editingStaff() ? 'Edit Staff Profile' : 'Add Staff Profile' }}</h2>
          <button type="button" class="btn-ghost" (click)="closeForm()">Cancel</button>
        </div>

        <form [formGroup]="form" (ngSubmit)="saveStaff()" class="staff-form">
          <div class="form-grid">
            <label>
              First Name *
              <input type="text" formControlName="firstName" placeholder="e.g. Dr. Amina" />
            </label>

            <label>
              Last Name *
              <input type="text" formControlName="lastName" placeholder="e.g. Ibrahim" />
            </label>

            <label>
              Position / Title
              <input type="text" formControlName="position" placeholder="e.g. Senior Research Fellow" />
            </label>

            <label>
              Department / Unit
              <select formControlName="departmentId">
                <option [ngValue]="null">— Select Department —</option>
                @for (dept of departments(); track dept.id) {
                  <option [ngValue]="dept.id">{{ dept.name }}</option>
                }
              </select>
            </label>

            <label>
              Email Address
              <input type="email" formControlName="email" placeholder="name@unimaid.edu.ng" />
            </label>

            <label>
              Phone Number
              <input type="text" formControlName="phone" placeholder="+234 ..." />
            </label>

            <label>
              Display Order
              <input type="number" min="0" formControlName="displayOrder" />
            </label>

            <label class="checkbox-field">
              <input type="checkbox" formControlName="isPublished" />
              <span>Publish on public website</span>
            </label>
          </div>

          <label>
            Biography / Research Focus
            <textarea rows="3" formControlName="biography" placeholder="Short academic profile and specialization..."></textarea>
          </label>

          <div class="photo-row">
            <div class="photo-preview">
              @if (photoPreviewUrl()) {
                <img [src]="photoPreviewUrl()" alt="Staff preview" />
              } @else {
                <span>No photo</span>
              }
            </div>

            <div class="photo-controls">
              <label>
                Upload Staff Photo (JPG, PNG, WebP, max 5 MB)
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" (change)="onPhotoSelected($event)" />
              </label>
              <label>
                Or Image URL / Path
                <input type="text" formControlName="photoUrl" placeholder="/images/Slide3.jpg or https://..." />
              </label>
              @if (photoPreviewUrl()) {
                <button type="button" class="btn-link danger" (click)="clearSelectedPhoto()">
                  Remove photo
                </button>
              }
            </div>
          </div>

          <div class="form-actions">
            <button type="button" class="btn-secondary" (click)="closeForm()">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="saving()">
              {{ saving() ? 'Saving...' : (editingStaff() ? 'Save Changes' : 'Create Staff Profile') }}
            </button>
          </div>
        </form>
      </section>
    }

    <section class="toolbar">
      <input
        type="search"
        [value]="searchTerm()"
        (input)="searchTerm.set($any($event.target).value)"
        placeholder="Search staff by name, position, or department..."
      />

      <select [value]="publishFilter()" (change)="publishFilter.set($any($event.target).value)">
        <option value="all">All Statuses ({{ staff().length }})</option>
        <option value="published">Published Only</option>
        <option value="draft">Hidden / Drafts</option>
      </select>
    </section>

    @if (loading()) {
      <div class="empty-state card">Loading staff profiles...</div>
    } @else if (filteredStaff().length === 0) {
      <div class="empty-state card">
        No staff profiles match your filter. Click "+ Add Staff Member" to add one.
      </div>
    } @else {
      <div class="staff-grid">
        @for (member of filteredStaff(); track member.id) {
          <article class="card staff-card">
            <div class="staff-card-top">
              <div class="staff-avatar">
                @if (member.photo_url) {
                  <img [src]="mediaUrl(member.photo_url)" [alt]="member.first_name + ' ' + member.last_name" />
                } @else {
                  <span>{{ member.first_name[0] }}{{ member.last_name[0] }}</span>
                }
              </div>

              <div class="staff-meta">
                <h3>{{ member.first_name }} {{ member.last_name }}</h3>
                <p class="position">{{ member.position || 'Research & Academic Staff' }}</p>
                @if (member.department_name) {
                  <span class="dept-chip">{{ member.department_name }}</span>
                }
              </div>

              <span class="status-pill" [class.published]="member.is_published">
                {{ member.is_published ? 'Published' : 'Hidden' }}
              </span>
            </div>

            @if (member.biography) {
              <p class="bio">{{ member.biography }}</p>
            }

            <div class="contact-line">
              @if (member.email) { <span>✉ {{ member.email }}</span> }
              @if (member.phone) { <span>☎ {{ member.phone }}</span> }
              <span>Order: {{ member.display_order }}</span>
            </div>

            <div class="card-actions">
              <button type="button" class="btn-secondary" (click)="openEditForm(member)">
                Edit
              </button>
              <button type="button" class="btn-secondary" (click)="togglePublish(member)">
                {{ member.is_published ? 'Unpublish' : 'Publish' }}
              </button>
              <button type="button" class="btn-danger" (click)="removeStaff(member)">
                Delete
              </button>
            </div>
          </article>
        }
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

    .alert {
      padding: 12px 16px;
      border-radius: 8px;
      margin-bottom: 16px;
      font-size: 13px;
    }
    .alert.success { background: var(--forest-green-light); color: var(--forest-green); border: 1px solid var(--success-border); }
    .alert.error { background: var(--danger-bg); color: var(--danger-text); border: 1px solid var(--danger-border); }

    .form-panel { padding: 24px; margin-bottom: 24px; }
    .form-panel-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    .form-panel-header h2 { margin: 0; font-size: 18px; }

    .staff-form { display: flex; flex-direction: column; gap: 16px; }
    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-slate-700);
    }
    input[type="text"],
    input[type="email"],
    input[type="number"],
    input[type="search"],
    select,
    textarea {
      padding: 10px 12px;
      border: 1px solid var(--border-strong);
      border-radius: 8px;
      background: var(--white);
      font-size: 13px;
    }
    .checkbox-field {
      flex-direction: row;
      align-items: center;
      gap: 8px;
      padding-top: 22px;
    }

    .photo-row {
      display: flex;
      gap: 18px;
      align-items: center;
      padding: 14px;
      background: var(--surface-slate-50);
      border: 1px solid var(--border-color);
      border-radius: 10px;
      flex-wrap: wrap;
    }
    .photo-preview {
      width: 92px;
      height: 92px;
      border-radius: 10px;
      overflow: hidden;
      background: var(--border-color);
      display: grid;
      place-items: center;
      font-size: 11px;
      color: var(--text-secondary);
      flex-shrink: 0;
    }
    .photo-preview img { width: 100%; height: 100%; object-fit: cover; }
    .photo-controls { flex: 1; min-width: 240px; display: flex; flex-direction: column; gap: 10px; }

    .form-actions { display: flex; justify-content: flex-end; gap: 10px; }

    .toolbar {
      display: flex;
      gap: 12px;
      margin-bottom: 18px;
      flex-wrap: wrap;
    }
    .toolbar input { flex: 1; min-width: 240px; }

    .staff-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }
    .staff-card { padding: 18px; display: flex; flex-direction: column; gap: 12px; }
    .staff-card-top { display: flex; gap: 14px; align-items: flex-start; }
    .staff-avatar {
      width: 60px;
      height: 60px;
      border-radius: 12px;
      overflow: hidden;
      background: var(--primary-blue-light);
      color: var(--primary-blue-dark);
      display: grid;
      place-items: center;
      font-weight: 800;
      flex-shrink: 0;
    }
    .staff-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .staff-meta { flex: 1; min-width: 0; }
    .staff-meta h3 { margin: 0 0 4px; font-size: 16px; }
    .position { margin: 0 0 6px; font-size: 13px; color: var(--text-slate-600); }
    .dept-chip {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--surface-slate-100);
      color: var(--text-slate-700);
      font-size: 11px;
      font-weight: 600;
    }
    .status-pill {
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: var(--amber-bg);
      color: var(--amber-text);
    }
    .status-pill.published { background: var(--forest-green-light); color: var(--forest-green); }

    .bio { margin: 0; font-size: 13px; color: var(--text-slate-600); line-height: 1.5; }
    .contact-line {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      font-size: 12px;
      color: var(--text-secondary);
    }
    .card-actions { display: flex; gap: 8px; margin-top: auto; padding-top: 6px; }

    .btn-secondary, .btn-danger, .btn-ghost, .btn-link {
      padding: 8px 14px;
      border-radius: 7px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-secondary { background: var(--white); border: 1px solid var(--border-strong); color: var(--text-slate-800); }
    .btn-secondary:hover { background: var(--surface-slate-50); }
    .btn-danger { background: var(--white); border: 1px solid var(--danger-border-strong); color: var(--danger-strong); }
    .btn-danger:hover { background: var(--danger-bg); }
    .btn-ghost { background: transparent; border: none; color: var(--text-secondary); }
    .btn-link { background: transparent; border: none; padding: 0; text-align: left; }
    .btn-link.danger { color: var(--danger-strong); }

    .empty-state { padding: 30px; text-align: center; color: var(--text-secondary); }

    @media (max-width: 850px) {
      .form-grid, .staff-grid { grid-template-columns: 1fr; }
    }
  `],
})
export class StaffManager implements OnInit {
  private readonly cms = inject(CmsService);
  private readonly fb = inject(FormBuilder);

  readonly staff = signal<StaffMember[]>([]);
  readonly departments = signal<Department[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly editingStaff = signal<StaffMember | null>(null);
  readonly error = signal('');
  readonly feedback = signal('');
  readonly searchTerm = signal('');
  readonly publishFilter = signal<'all' | 'published' | 'draft'>('all');

  readonly uploadedPhotoDataUrl = signal<string | null>(null);
  readonly uploadedPhotoFileName = signal<string | null>(null);
  readonly clearExistingPhoto = signal(false);

  readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    departmentId: [null as number | null],
    position: [''],
    email: ['', [Validators.email]],
    phone: [''],
    biography: [''],
    photoUrl: [''],
    displayOrder: [0],
    isPublished: [true],
  });

  readonly filteredStaff = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const filter = this.publishFilter();

    return this.staff().filter((item) => {
      if (filter === 'published' && !item.is_published) return false;
      if (filter === 'draft' && item.is_published) return false;
      if (!query) return true;

      const haystack = [
        item.first_name,
        item.last_name,
        item.position,
        item.department_name,
        item.email,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  });

  mediaUrl(path: string | null | undefined): string {
    return resolveMediaUrl(path);
  }

  photoPreviewUrl(): string {
    if (this.clearExistingPhoto()) return '';
    if (this.uploadedPhotoDataUrl()) return this.uploadedPhotoDataUrl()!;
    const urlValue = this.form.controls.photoUrl.value.trim();
    return urlValue ? resolveMediaUrl(urlValue) : '';
  }

  async ngOnInit(): Promise<void> {
    await this.loadData();
  }

  async loadData(): Promise<void> {
    this.loading.set(true);
    try {
      const [staffList, departmentList] = await Promise.all([
        this.cms.listStaff(),
        this.cms.listDepartments(),
      ]);
      this.staff.set(staffList);
      this.departments.set(departmentList);
    } catch {
      this.error.set('Unable to load staff records.');
    } finally {
      this.loading.set(false);
    }
  }

  openCreateForm(): void {
    this.editingStaff.set(null);
    this.error.set('');
    this.feedback.set('');
    this.uploadedPhotoDataUrl.set(null);
    this.uploadedPhotoFileName.set(null);
    this.clearExistingPhoto.set(false);
    this.form.reset({
      firstName: '',
      lastName: '',
      departmentId: null,
      position: '',
      email: '',
      phone: '',
      biography: '',
      photoUrl: '',
      displayOrder: 0,
      isPublished: true,
    });
    this.showForm.set(true);
  }

  openEditForm(member: StaffMember): void {
    this.editingStaff.set(member);
    this.error.set('');
    this.feedback.set('');
    this.uploadedPhotoDataUrl.set(null);
    this.uploadedPhotoFileName.set(null);
    this.clearExistingPhoto.set(false);
    this.form.reset({
      firstName: member.first_name,
      lastName: member.last_name,
      departmentId: member.department_id,
      position: member.position ?? '',
      email: member.email ?? '',
      phone: member.phone ?? '',
      biography: member.biography ?? '',
      photoUrl: member.photo_url ?? '',
      displayOrder: member.display_order,
      isPublished: member.is_published,
    });
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingStaff.set(null);
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      this.error.set('Photo must be 5 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.uploadedPhotoDataUrl.set(reader.result);
        this.uploadedPhotoFileName.set(file.name);
        this.clearExistingPhoto.set(false);
      }
    };
    reader.readAsDataURL(file);
  }

  clearSelectedPhoto(): void {
    this.uploadedPhotoDataUrl.set(null);
    this.uploadedPhotoFileName.set(null);
    this.form.controls.photoUrl.setValue('');
    this.clearExistingPhoto.set(true);
  }

  async saveStaff(): Promise<void> {
    this.error.set('');
    this.feedback.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please fill in valid required staff fields.');
      return;
    }

    const raw = this.form.getRawValue();
    this.saving.set(true);

    try {
      const payload = {
        firstName: raw.firstName.trim(),
        lastName: raw.lastName.trim(),
        departmentId: raw.departmentId,
        position: raw.position.trim() || null,
        email: raw.email.trim() || null,
        phone: raw.phone.trim() || null,
        biography: raw.biography.trim() || null,
        photoUrl: this.clearExistingPhoto() ? null : raw.photoUrl.trim() || null,
        photoDataUrl: this.uploadedPhotoDataUrl() ?? undefined,
        photoFileName: this.uploadedPhotoFileName() ?? undefined,
        clearPhoto: this.clearExistingPhoto() || undefined,
        displayOrder: Number(raw.displayOrder) || 0,
        isPublished: raw.isPublished,
      };

      const target = this.editingStaff();
      if (target) {
        await this.cms.updateStaff(target.id, payload);
        this.feedback.set('Staff profile updated successfully.');
      } else {
        await this.cms.createStaff(payload);
        this.feedback.set('Staff profile added successfully.');
      }

      this.closeForm();
      await this.loadData();
    } catch (err: unknown) {
      const apiErr = err as { error?: { message?: string } };
      this.error.set(apiErr?.error?.message || 'Unable to save staff profile.');
    } finally {
      this.saving.set(false);
    }
  }

  async togglePublish(member: StaffMember): Promise<void> {
    this.error.set('');
    this.feedback.set('');
    try {
      await this.cms.updateStaff(member.id, { isPublished: !member.is_published });
      this.feedback.set(
        member.is_published ? 'Staff profile hidden from public site.' : 'Staff profile published.',
      );
      await this.loadData();
    } catch {
      this.error.set('Unable to update publication status.');
    }
  }

  async removeStaff(member: StaffMember): Promise<void> {
    if (!confirm(`Remove ${member.first_name} ${member.last_name} from staff?`)) {
      return;
    }

    this.error.set('');
    this.feedback.set('');
    try {
      await this.cms.deleteStaff(member.id);
      this.feedback.set('Staff profile removed.');
      await this.loadData();
    } catch {
      this.error.set('Unable to delete staff profile.');
    }
  }
}
