import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import {
  CmsService,
  Facility,
} from '../../../core/services/cms.service';
import { resolveMediaUrl } from '../../../core/services/media-url';

@Component({
  selector: 'app-facilities-manager',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="page-head">
      <div>
        <h1>Facilities</h1>
        <p>Manage laboratories, equipment, and Centre facilities.</p>
      </div>
      <button type="button" class="btn-primary" (click)="openCreateForm()">
        + Add Facility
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
          <h2>{{ editingFacility() ? 'Edit Facility' : 'Add Facility' }}</h2>
          <button type="button" class="btn-ghost" (click)="closeForm()">Cancel</button>
        </div>

        <form [formGroup]="form" (ngSubmit)="saveFacility()" class="facility-form">
          <div class="form-grid">
            <label class="full-col">
              Name *
              <input type="text" formControlName="name" placeholder="e.g. Molecular Biology Laboratory" />
            </label>

            <label>
              Location
              <input type="text" formControlName="location" placeholder="Building / room" />
            </label>

            <label>
              Image URL
              <input type="url" formControlName="imageUrl" placeholder="https://..." />
            </label>
          </div>

          <div class="cover-row">
            <div class="cover-preview">
              @if (previewUrl()) {
                <img [src]="previewUrl()" alt="Facility image preview" />
              } @else {
                <span>No image selected</span>
              }
            </div>

            <div class="cover-controls">
              <label>
                Choose Image (JPG, PNG, WebP, GIF · max 5 MB)
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" (change)="onFileSelected($event)" />
              </label>
              @if (uploadedImageFileName()) {
                <span class="file-name">Selected: {{ uploadedImageFileName() }}</span>
              }
              @if (previewUrl()) {
                <button type="button" class="btn-link danger" (click)="clearImage()">
                  Remove image
                </button>
              }
            </div>
          </div>

          <label>
            Description
            <textarea rows="5" formControlName="description" placeholder="Equipment, capacity, and usage details..."></textarea>
          </label>

          <label class="checkbox-field">
            <input type="checkbox" formControlName="isAvailable" />
            <span>Available on public website</span>
          </label>

          <div class="form-actions">
            <button type="button" class="btn-secondary" (click)="closeForm()">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="saving()">
              {{ saving() ? 'Saving...' : (editingFacility() ? 'Save Changes' : 'Add Facility') }}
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
        placeholder="Search by name, location, or description..."
      />

      <select [value]="availabilityFilter()" (change)="availabilityFilter.set($any($event.target).value)">
        <option value="all">All Facilities ({{ facilities().length }})</option>
        <option value="available">Available Only</option>
        <option value="unavailable">Unavailable</option>
      </select>
    </section>

    @if (loading()) {
      <div class="card empty-state">Loading facilities...</div>
    } @else if (filteredFacilities().length === 0) {
      <div class="card empty-state">
        No facilities match your filter. Click "+ Add Facility" to create one.
      </div>
    } @else {
      <div class="facility-list">
        @for (facility of filteredFacilities(); track facility.id) {
          <article class="card facility-card">
            @if (facility.image_url) {
              <div class="facility-cover">
                <img [src]="mediaUrl(facility.image_url)" [alt]="facility.name" />
              </div>
            }

            <div class="facility-body">
              <div class="facility-top">
                @if (facility.location) {
                  <span class="date-chip">{{ facility.location }}</span>
                }
                <span class="vis-badge" [class.published]="facility.is_available">
                  {{ facility.is_available ? 'Available' : 'Unavailable' }}
                </span>
              </div>

              <h3>{{ facility.name }}</h3>

              @if (facility.description) {
                <p class="description">{{ facility.description }}</p>
              }

              <div class="card-actions">
                <button type="button" class="btn-secondary" (click)="openEditForm(facility)">
                  Edit
                </button>
                <button type="button" class="btn-secondary" (click)="toggleAvailability(facility)">
                  {{ facility.is_available ? 'Mark Unavailable' : 'Mark Available' }}
                </button>
                <button type="button" class="btn-danger" (click)="removeFacility(facility)">
                  Delete
                </button>
              </div>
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

    .alert { padding: 12px 16px; border-radius: 8px; margin-bottom: 16px; font-size: 13px; }
    .alert.success { background: var(--forest-green-light); color: var(--forest-green); border: 1px solid var(--success-border); }
    .alert.error { background: var(--danger-bg); color: var(--danger-text); border: 1px solid var(--danger-border); }

    .form-panel { padding: 24px; margin-bottom: 24px; }
    .form-panel-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .form-panel-header h2 { margin: 0; font-size: 18px; }

    .facility-form { display: flex; flex-direction: column; gap: 16px; }
    .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    .full-col { grid-column: 1 / -1; }

    label { display: flex; flex-direction: column; gap: 6px; font-size: 12px; font-weight: 600; color: var(--text-slate-700); }
    input[type="text"], input[type="url"], input[type="search"], select, textarea {
      padding: 10px 12px;
      border: 1px solid var(--border-strong);
      border-radius: 8px;
      background: var(--white);
      font-size: 13px;
    }
    .checkbox-field { flex-direction: row; align-items: center; gap: 8px; }
    .form-actions { display: flex; justify-content: flex-end; gap: 10px; }

    .cover-row {
      display: flex;
      gap: 16px;
      align-items: center;
      background: var(--surface-slate-50);
      border: 1px solid var(--border-color);
      border-radius: 10px;
      padding: 14px;
      flex-wrap: wrap;
    }
    .cover-preview {
      width: 150px;
      height: 100px;
      border-radius: 8px;
      overflow: hidden;
      background: var(--border-color);
      display: grid;
      place-items: center;
      font-size: 11px;
      color: var(--text-secondary);
      flex-shrink: 0;
    }
    .cover-preview img { width: 100%; height: 100%; object-fit: cover; }
    .cover-controls { flex: 1; min-width: 240px; display: flex; flex-direction: column; gap: 10px; }
    .file-name { font-size: 12px; color: var(--text-slate-600); }

    .toolbar { display: flex; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
    .toolbar input { flex: 1; min-width: 240px; }

    .facility-list { display: flex; flex-direction: column; gap: 14px; }
    .facility-card { overflow: hidden; display: flex; flex-direction: column; }
    .facility-cover { height: 200px; background: var(--border-color); }
    .facility-cover img { width: 100%; height: 200px; object-fit: cover; display: block; }
    .facility-body { padding: 20px; display: flex; flex-direction: column; gap: 8px; }
    .facility-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }

    .date-chip { font-size: 12px; color: var(--text-secondary); font-weight: 600; }
    .vis-badge {
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: var(--amber-bg);
      color: var(--amber-text);
    }
    .vis-badge.published { background: var(--forest-green-light); color: var(--forest-green); }

    .facility-body h3 { margin: 4px 0 0; font-size: 17px; line-height: 1.4; }
    .description { margin: 4px 0 0; font-size: 13px; color: var(--text-slate-600); line-height: 1.5; white-space: pre-wrap; }

    .card-actions { display: flex; gap: 8px; padding-top: 8px; flex-wrap: wrap; }
    .btn-secondary, .btn-danger, .btn-ghost, .btn-link {
      padding: 8px 14px;
      border-radius: 7px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-secondary { background: var(--white); border: 1px solid var(--border-strong); color: var(--text-slate-800); }
    .btn-danger { background: var(--white); border: 1px solid var(--danger-border-strong); color: var(--danger-strong); }
    .btn-ghost { background: transparent; border: none; color: var(--text-secondary); }
    .btn-link { background: transparent; border: none; padding: 0; text-align: left; }
    .btn-link.danger { color: var(--danger-strong); }
    .empty-state { padding: 30px; text-align: center; color: var(--text-secondary); }

    @media (max-width: 750px) { .form-grid { grid-template-columns: 1fr; } }
  `],
})
export class FacilitiesManager implements OnInit {
  private readonly cms = inject(CmsService);
  private readonly fb = inject(FormBuilder);

  readonly facilities = signal<Facility[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly editingFacility = signal<Facility | null>(null);
  readonly error = signal('');
  readonly feedback = signal('');
  readonly searchTerm = signal('');
  readonly availabilityFilter = signal<'all' | 'available' | 'unavailable'>('all');

  readonly uploadedImageDataUrl = signal<string | null>(null);
  readonly uploadedImageFileName = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
    location: [''],
    imageUrl: [''],
    isAvailable: [true],
  });

  readonly filteredFacilities = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const filter = this.availabilityFilter();

    return this.facilities().filter((item) => {
      if (filter === 'available' && !item.is_available) return false;
      if (filter === 'unavailable' && item.is_available) return false;
      if (!query) return true;

      const haystack = [item.name, item.location, item.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  });

  mediaUrl(path: string | null | undefined): string {
    return resolveMediaUrl(path);
  }

  previewUrl(): string {
    if (this.uploadedImageDataUrl()) return this.uploadedImageDataUrl()!;
    const raw = this.form.controls.imageUrl.value.trim();
    if (raw) return resolveMediaUrl(raw);
    const existing = this.editingFacility()?.image_url;
    return existing ? resolveMediaUrl(existing) : '';
  }

  async ngOnInit(): Promise<void> {
    await this.loadFacilities();
  }

  async loadFacilities(): Promise<void> {
    this.loading.set(true);
    try {
      this.facilities.set(await this.cms.listFacilities());
    } catch {
      this.error.set('Unable to load facilities.');
    } finally {
      this.loading.set(false);
    }
  }

  openCreateForm(): void {
    this.editingFacility.set(null);
    this.error.set('');
    this.feedback.set('');
    this.resetImage();
    this.form.reset({
      name: '',
      description: '',
      location: '',
      imageUrl: '',
      isAvailable: true,
    });
    this.showForm.set(true);
  }

  openEditForm(facility: Facility): void {
    this.editingFacility.set(facility);
    this.error.set('');
    this.feedback.set('');
    this.resetImage();
    this.form.reset({
      name: facility.name,
      description: facility.description ?? '',
      location: facility.location ?? '',
      imageUrl: facility.image_url ?? '',
      isAvailable: facility.is_available,
    });
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingFacility.set(null);
    this.resetImage();
  }

  resetImage(): void {
    this.uploadedImageDataUrl.set(null);
    this.uploadedImageFileName.set(null);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      this.error.set('Image must be 5 MB or smaller.');
      input.value = '';
      return;
    }

    if (!/^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.type)) {
      this.error.set('Unsupported image type. Use JPG, PNG, WebP, or GIF.');
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.uploadedImageDataUrl.set(reader.result);
        this.uploadedImageFileName.set(file.name);
        this.error.set('');
      }
    };
    reader.readAsDataURL(file);
  }

  clearImage(): void {
    this.resetImage();
    this.form.controls.imageUrl.setValue('');
  }

  async saveFacility(): Promise<void> {
    this.error.set('');
    this.feedback.set('');

    const hasFile = !!this.uploadedImageDataUrl();
    const hasUrl = !!this.form.controls.imageUrl.value.trim();

    if (hasFile && hasUrl) {
      this.error.set('Provide either an image URL or an uploaded file, not both.');
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please provide a valid facility name.');
      return;
    }

    const raw = this.form.getRawValue();
    this.saving.set(true);

    try {
      const payload = {
        name: raw.name.trim(),
        description: raw.description.trim() || null,
        location: raw.location.trim() || null,
        imageUrl: hasFile ? null : raw.imageUrl.trim() || null,
        imageDataUrl: this.uploadedImageDataUrl() ?? undefined,
        imageFileName: this.uploadedImageFileName() ?? undefined,
        isAvailable: raw.isAvailable,
      };

      const target = this.editingFacility();
      if (target) {
        await this.cms.updateFacility(target.id, payload);
        this.feedback.set('Facility updated.');
      } else {
        await this.cms.createFacility(payload);
        this.feedback.set('Facility added.');
      }

      this.closeForm();
      await this.loadFacilities();
    } catch (err: unknown) {
      const apiErr = err as { error?: { message?: string } };
      this.error.set(apiErr?.error?.message || 'Unable to save facility.');
    } finally {
      this.saving.set(false);
    }
  }

  async toggleAvailability(facility: Facility): Promise<void> {
    this.error.set('');
    this.feedback.set('');
    try {
      await this.cms.updateFacility(facility.id, { isAvailable: !facility.is_available });
      this.feedback.set(
        facility.is_available ? 'Facility marked unavailable.' : 'Facility marked available.',
      );
      await this.loadFacilities();
    } catch {
      this.error.set('Unable to update facility availability.');
    }
  }

  async removeFacility(facility: Facility): Promise<void> {
    if (!confirm(`Delete facility "${facility.name}"?`)) {
      return;
    }

    this.error.set('');
    this.feedback.set('');
    try {
      await this.cms.deleteFacility(facility.id);
      this.feedback.set('Facility deleted.');
      await this.loadFacilities();
    } catch {
      this.error.set('Unable to delete facility.');
    }
  }
}