import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';

import {
  CmsService,
  CentreEvent,
} from '../../../core/services/cms.service';
import { resolveMediaUrl } from '../../../core/services/media-url';

function endDateAfterStart(control: AbstractControl): ValidationErrors | null {
  const start = control.get('startDate')?.value as string;
  const end = control.get('endDate')?.value as string;
  if (start && end && end < start) {
    return { endBeforeStart: true };
  }
  return null;
}

@Component({
  selector: 'app-events-manager',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="page-head">
      <div>
        <h1>Events</h1>
        <p>Manage conferences, workshops, seminars, and Centre events.</p>
      </div>
      <button type="button" class="btn-primary" (click)="openCreateForm()">
        + Add Event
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
          <h2>{{ editingEvent() ? 'Edit Event' : 'Add Event' }}</h2>
          <button type="button" class="btn-ghost" (click)="closeForm()">Cancel</button>
        </div>

        <form [formGroup]="form" (ngSubmit)="saveEvent()" class="event-form">
          <div class="form-grid">
            <label class="full-col">
              Title *
              <input type="text" formControlName="title" placeholder="Name of the event" />
            </label>

            <label>
              Event Type
              <input type="text" formControlName="eventType" placeholder="e.g. Conference, Workshop" />
            </label>

            <label>
              Location
              <input type="text" formControlName="location" placeholder="Venue or online" />
            </label>

            <label>
              Start Date
              <input type="date" formControlName="startDate" />
            </label>

            <label>
              End Date
              <input type="date" formControlName="endDate" />
            </label>

            <label class="full-col">
              Image URL
              <input type="url" formControlName="imageUrl" placeholder="https://..." />
            </label>
          </div>

          @if (form.hasError('endBeforeStart')) {
            <div class="alert error">End date must be on or after the start date.</div>
          }

          <div class="cover-row">
            <div class="cover-preview">
              @if (previewUrl()) {
                <img [src]="previewUrl()" alt="Event image preview" />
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
            <textarea rows="5" formControlName="description" placeholder="Details, agenda, and participation information..."></textarea>
          </label>

          <label class="checkbox-field">
            <input type="checkbox" formControlName="isPublished" />
            <span>Publish on public website</span>
          </label>

          <div class="form-actions">
            <button type="button" class="btn-secondary" (click)="closeForm()">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="saving()">
              {{ saving() ? 'Saving...' : (editingEvent() ? 'Save Changes' : 'Add Event') }}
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
        placeholder="Search by title, type, location, or description..."
      />

      <select [value]="publishFilter()" (change)="publishFilter.set($any($event.target).value)">
        <option value="all">All Events ({{ events().length }})</option>
        <option value="published">Published Only</option>
        <option value="draft">Drafts / Hidden</option>
      </select>
    </section>

    @if (loading()) {
      <div class="card empty-state">Loading events...</div>
    } @else if (filteredEvents().length === 0) {
      <div class="card empty-state">
        No events match your filter. Click "+ Add Event" to create one.
      </div>
    } @else {
      <div class="event-list">
        @for (event of filteredEvents(); track event.id) {
          <article class="card event-card">
            @if (event.image_url) {
              <div class="event-cover">
                <img [src]="mediaUrl(event.image_url)" [alt]="event.title" />
              </div>
            }

            <div class="event-body">
              <div class="event-top">
                <div class="event-tags">
                  @if (event.event_type) {
                    <span class="type-chip">{{ event.event_type }}</span>
                  }
                  @if (event.location) {
                    <span class="date-chip">{{ event.location }}</span>
                  }
                </div>
                <span class="vis-badge" [class.published]="event.is_published">
                  {{ event.is_published ? 'Published' : 'Draft' }}
                </span>
              </div>

              <h3>{{ event.title }}</h3>

              @if (event.start_date || event.end_date) {
                <p class="venue">{{ event.start_date || '—' }} to {{ event.end_date || '—' }}</p>
              }

              @if (event.description) {
                <p class="description">{{ event.description }}</p>
              }

              <div class="card-actions">
                <button type="button" class="btn-secondary" (click)="openEditForm(event)">
                  Edit
                </button>
                <button type="button" class="btn-secondary" (click)="togglePublish(event)">
                  {{ event.is_published ? 'Unpublish' : 'Publish' }}
                </button>
                <button type="button" class="btn-danger" (click)="removeEvent(event)">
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

    .event-form { display: flex; flex-direction: column; gap: 16px; }
    .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    .full-col { grid-column: 1 / -1; }

    label { display: flex; flex-direction: column; gap: 6px; font-size: 12px; font-weight: 600; color: var(--text-slate-700); }
    input[type="text"], input[type="url"], input[type="date"], input[type="search"], select, textarea {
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

    .event-list { display: flex; flex-direction: column; gap: 14px; }
    .event-card { overflow: hidden; display: flex; flex-direction: column; }
    .event-cover { height: 200px; background: var(--border-color); }
    .event-cover img { width: 100%; height: 200px; object-fit: cover; display: block; }
    .event-body { padding: 20px; display: flex; flex-direction: column; gap: 8px; }
    .event-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
    .event-tags { display: flex; gap: 8px; align-items: center; }

    .type-chip {
      padding: 3px 9px;
      border-radius: 6px;
      background: var(--primary-blue-light);
      color: var(--primary-blue-dark);
      font-size: 11px;
      font-weight: 700;
    }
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

    .event-body h3 { margin: 4px 0 0; font-size: 17px; line-height: 1.4; }
    .venue { margin: 0; font-size: 12px; color: var(--text-secondary); font-weight: 600; }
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
export class EventsManager implements OnInit {
  private readonly cms = inject(CmsService);
  private readonly fb = inject(FormBuilder);

  readonly events = signal<CentreEvent[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly editingEvent = signal<CentreEvent | null>(null);
  readonly error = signal('');
  readonly feedback = signal('');
  readonly searchTerm = signal('');
  readonly publishFilter = signal<'all' | 'published' | 'draft'>('all');

  readonly uploadedImageDataUrl = signal<string | null>(null);
  readonly uploadedImageFileName = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group(
    {
      title: ['', [Validators.required, Validators.minLength(3)]],
      description: [''],
      eventType: [''],
      location: [''],
      startDate: [''],
      endDate: [''],
      imageUrl: [''],
      isPublished: [true],
    },
    { validators: [endDateAfterStart] },
  );

  readonly filteredEvents = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const filter = this.publishFilter();

    return this.events().filter((item) => {
      if (filter === 'published' && !item.is_published) return false;
      if (filter === 'draft' && item.is_published) return false;
      if (!query) return true;

      const haystack = [item.title, item.event_type, item.location, item.description]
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
    const existing = this.editingEvent()?.image_url;
    return existing ? resolveMediaUrl(existing) : '';
  }

  async ngOnInit(): Promise<void> {
    await this.loadEvents();
  }

  async loadEvents(): Promise<void> {
    this.loading.set(true);
    try {
      this.events.set(await this.cms.listEvents());
    } catch {
      this.error.set('Unable to load events.');
    } finally {
      this.loading.set(false);
    }
  }

  openCreateForm(): void {
    this.editingEvent.set(null);
    this.error.set('');
    this.feedback.set('');
    this.resetImage();
    this.form.reset({
      title: '',
      description: '',
      eventType: '',
      location: '',
      startDate: '',
      endDate: '',
      imageUrl: '',
      isPublished: true,
    });
    this.showForm.set(true);
  }

  openEditForm(event: CentreEvent): void {
    this.editingEvent.set(event);
    this.error.set('');
    this.feedback.set('');
    this.resetImage();
    this.form.reset({
      title: event.title,
      description: event.description ?? '',
      eventType: event.event_type ?? '',
      location: event.location ?? '',
      startDate: event.start_date ?? '',
      endDate: event.end_date ?? '',
      imageUrl: event.image_url ?? '',
      isPublished: event.is_published,
    });
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingEvent.set(null);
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

  async saveEvent(): Promise<void> {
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
      if (this.form.hasError('endBeforeStart')) {
        this.error.set('End date must be on or after the start date.');
      } else {
        this.error.set('Please provide a valid event title.');
      }
      return;
    }

    const raw = this.form.getRawValue();
    this.saving.set(true);

    try {
      const payload = {
        title: raw.title.trim(),
        description: raw.description.trim() || null,
        eventType: raw.eventType.trim() || null,
        location: raw.location.trim() || null,
        startDate: raw.startDate || null,
        endDate: raw.endDate || null,
        imageUrl: hasFile ? null : raw.imageUrl.trim() || null,
        imageDataUrl: this.uploadedImageDataUrl() ?? undefined,
        imageFileName: this.uploadedImageFileName() ?? undefined,
        isPublished: raw.isPublished,
      };

      const target = this.editingEvent();
      if (target) {
        await this.cms.updateEvent(target.id, payload);
        this.feedback.set('Event updated.');
      } else {
        await this.cms.createEvent(payload);
        this.feedback.set('Event added.');
      }

      this.closeForm();
      await this.loadEvents();
    } catch (err: unknown) {
      const apiErr = err as { error?: { message?: string } };
      this.error.set(apiErr?.error?.message || 'Unable to save event.');
    } finally {
      this.saving.set(false);
    }
  }

  async togglePublish(event: CentreEvent): Promise<void> {
    this.error.set('');
    this.feedback.set('');
    try {
      await this.cms.updateEvent(event.id, { isPublished: !event.is_published });
      this.feedback.set(
        event.is_published ? 'Event hidden from public site.' : 'Event published.',
      );
      await this.loadEvents();
    } catch {
      this.error.set('Unable to update event status.');
    }
  }

  async removeEvent(event: CentreEvent): Promise<void> {
    if (!confirm(`Delete event "${event.title}"?`)) {
      return;
    }

    this.error.set('');
    this.feedback.set('');
    try {
      await this.cms.deleteEvent(event.id);
      this.feedback.set('Event deleted.');
      await this.loadEvents();
    } catch {
      this.error.set('Unable to delete event.');
    }
  }
}