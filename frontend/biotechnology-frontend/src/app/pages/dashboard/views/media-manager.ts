import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';

import {
  CmsService,
  MediaAsset,
  MediaPlacement,
} from '../../../core/services/cms.service';
import { resolveMediaUrl } from '../../../core/services/media-url';

@Component({
  selector: 'app-media-manager',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="page-head">
      <div>
        <h1>UI Images &amp; Gallery</h1>
        <p>Add, reorder, hide, or remove images shown on the homepage slideshow and gallery.</p>
      </div>
      <button type="button" class="btn-primary" (click)="openAddForm()">
        + Add Image to UI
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
          <h2>{{ editingMedia() ? 'Edit UI Image' : 'Add New UI Image' }}</h2>
          <button type="button" class="btn-ghost" (click)="closeForm()">Cancel</button>
        </div>

        <form [formGroup]="form" (ngSubmit)="saveMedia()" class="media-form">
          <div class="preview-strip">
            <div class="image-preview">
              @if (previewUrl()) {
                <img [src]="previewUrl()" alt="Image preview" />
              } @else {
                <span>Select a file or paste an image URL</span>
              }
            </div>

            <div class="upload-inputs">
              <label>
                Upload Image File (JPG, PNG, WebP, GIF · max 5 MB)
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" (change)="onFileSelected($event)" />
              </label>
              <label>
                Or Image URL / Asset Path
                <input type="text" formControlName="imageUrl" placeholder="/images/Slide1.jpg or https://..." />
              </label>
            </div>
          </div>

          <div class="form-grid">
            <label>
              UI Placement Section
              <select formControlName="placement">
                <option value="hero">Homepage Hero Slideshow</option>
                <option value="gallery">Photo Gallery</option>
                <option value="facilities">Facilities Section</option>
                <option value="general">General Media Library</option>
              </select>
            </label>

            <label>
              Display Order
              <input type="number" min="0" formControlName="displayOrder" />
            </label>

            <label>
              Image Title
              <input type="text" formControlName="title" placeholder="e.g. Molecular Biology Lab" />
            </label>

            <label>
              Alt Text (Accessibility &amp; SEO)
              <input type="text" formControlName="altText" placeholder="Describe what is shown in the image" />
            </label>
          </div>

          <label>
            Caption / Description
            <textarea rows="2" formControlName="caption" placeholder="Optional caption shown in slideshow or gallery..."></textarea>
          </label>

          <label class="checkbox-field">
            <input type="checkbox" formControlName="isPublished" />
            <span>Show this image on the live public UI</span>
          </label>

          <div class="form-actions">
            <button type="button" class="btn-secondary" (click)="closeForm()">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="saving()">
              {{ saving() ? 'Saving...' : (editingMedia() ? 'Save Changes' : 'Add Image') }}
            </button>
          </div>
        </form>
      </section>
    }

    <div class="filter-tabs">
      @for (tab of placementTabs; track tab.value) {
        <button
          type="button"
          class="tab-btn"
          [class.active]="activeFilter() === tab.value"
          (click)="activeFilter.set(tab.value)"
        >
          {{ tab.label }}
        </button>
      }
    </div>

    @if (loading()) {
      <div class="empty-state card">Loading UI images...</div>
    } @else if (filteredMedia().length === 0) {
      <div class="empty-state card">
        No images in this placement yet. Click "+ Add Image to UI" to upload or add one.
      </div>
    } @else {
      <div class="media-grid">
        @for (item of filteredMedia(); track item.id) {
          <article class="card media-card">
            <div class="media-thumb">
              <img [src]="mediaUrl(item.storage_path)" [alt]="item.alt_text || item.title || item.file_name" />
              <span class="placement-badge">{{ formatPlacement(item.placement) }}</span>
              <span class="vis-badge" [class.visible]="item.is_published">
                {{ item.is_published ? 'Visible in UI' : 'Hidden' }}
              </span>
            </div>

            <div class="media-body">
              <h3>{{ item.title || item.file_name }}</h3>
              @if (item.caption) {
                <p class="caption">{{ item.caption }}</p>
              }
              <small class="meta-line">
                Order: {{ item.display_order }} · {{ item.file_name }}
              </small>

              <div class="card-actions">
                <button type="button" class="btn-secondary" (click)="openEditForm(item)">
                  Edit
                </button>
                <button type="button" class="btn-secondary" (click)="toggleVisibility(item)">
                  {{ item.is_published ? 'Hide' : 'Show' }}
                </button>
                <button type="button" class="btn-danger" (click)="removeMedia(item)">
                  Remove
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

    .media-form { display: flex; flex-direction: column; gap: 16px; }
    .preview-strip {
      display: flex;
      gap: 16px;
      align-items: center;
      background: var(--surface-slate-50);
      border: 1px solid var(--border-color);
      border-radius: 10px;
      padding: 14px;
      flex-wrap: wrap;
    }
    .image-preview {
      width: 180px;
      height: 112px;
      border-radius: 8px;
      overflow: hidden;
      background: var(--border-color);
      display: grid;
      place-items: center;
      text-align: center;
      padding: 8px;
      font-size: 11px;
      color: var(--text-secondary);
      flex-shrink: 0;
    }
    .image-preview img { width: 100%; height: 100%; object-fit: cover; }
    .upload-inputs { flex: 1; min-width: 240px; display: flex; flex-direction: column; gap: 10px; }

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
    input[type="number"],
    select,
    textarea {
      padding: 10px 12px;
      border: 1px solid var(--border-strong);
      border-radius: 8px;
      background: var(--white);
      font-size: 13px;
    }
    .checkbox-field { flex-direction: row; align-items: center; gap: 8px; }
    .form-actions { display: flex; justify-content: flex-end; gap: 10px; }

    .filter-tabs {
      display: flex;
      gap: 8px;
      margin-bottom: 18px;
      flex-wrap: wrap;
    }
    .tab-btn {
      padding: 8px 14px;
      border-radius: 999px;
      border: 1px solid var(--border-strong);
      background: var(--white);
      color: var(--text-slate-700);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .tab-btn.active {
      background: var(--forest-green);
      border-color: var(--forest-green);
      color: var(--white);
    }

    .media-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 18px;
    }
    .media-card { overflow: hidden; display: flex; flex-direction: column; }
    .media-thumb {
      position: relative;
      height: 180px;
      background: var(--border-color);
    }
    .media-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .placement-badge,
    .vis-badge {
      position: absolute;
      top: 10px;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 700;
    }
    .placement-badge { left: 10px; background: rgba(4, 36, 28, .82); color: var(--white); }
    .vis-badge { right: 10px; background: var(--amber-bg); color: var(--amber-text); }
    .vis-badge.visible { background: var(--forest-green-light); color: var(--forest-green); }

    .media-body {
      padding: 15px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      flex: 1;
    }
    .media-body h3 { margin: 0; font-size: 14px; }
    .caption { margin: 0; font-size: 12px; color: var(--text-slate-600); line-height: 1.5; }
    .meta-line { font-size: 11px; color: var(--text-secondary); }

    .card-actions { display: flex; gap: 8px; margin-top: auto; padding-top: 6px; }

    .btn-secondary, .btn-danger, .btn-ghost {
      padding: 7px 12px;
      border-radius: 7px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-secondary { background: var(--white); border: 1px solid var(--border-strong); color: var(--text-slate-800); }
    .btn-danger { background: var(--white); border: 1px solid var(--danger-border-strong); color: var(--danger-strong); }
    .btn-ghost { background: transparent; border: none; color: var(--text-secondary); }

    .empty-state { padding: 30px; text-align: center; color: var(--text-secondary); }

    @media (max-width: 1050px) {
      .media-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 700px) {
      .form-grid, .media-grid { grid-template-columns: 1fr; }
    }
  `],
})
export class MediaManager implements OnInit {
  private readonly cms = inject(CmsService);
  private readonly fb = inject(FormBuilder);

  readonly media = signal<MediaAsset[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly editingMedia = signal<MediaAsset | null>(null);
  readonly activeFilter = signal<'all' | MediaPlacement>('all');
  readonly error = signal('');
  readonly feedback = signal('');

  readonly uploadedDataUrl = signal<string | null>(null);
  readonly uploadedFileName = signal<string | null>(null);

  readonly placementTabs: { value: 'all' | MediaPlacement; label: string }[] = [
    { value: 'all', label: 'All Images' },
    { value: 'hero', label: 'Hero Slideshow' },
    { value: 'gallery', label: 'Gallery' },
    { value: 'facilities', label: 'Facilities' },
    { value: 'general', label: 'General' },
  ];

  readonly form = this.fb.nonNullable.group({
    placement: ['hero' as MediaPlacement],
    title: [''],
    altText: [''],
    caption: [''],
    imageUrl: [''],
    displayOrder: [0],
    isPublished: [true],
  });

  readonly filteredMedia = computed(() => {
    const filter = this.activeFilter();
    if (filter === 'all') return this.media();
    return this.media().filter((item) => item.placement === filter);
  });

  mediaUrl(path: string): string {
    return resolveMediaUrl(path);
  }

  formatPlacement(placement: MediaPlacement): string {
    const map: Record<MediaPlacement, string> = {
      hero: 'Hero Slide',
      gallery: 'Gallery',
      facilities: 'Facilities',
      staff: 'Staff',
      general: 'General',
    };
    return map[placement] ?? placement;
  }

  previewUrl(): string {
    if (this.uploadedDataUrl()) return this.uploadedDataUrl()!;
    const raw = this.form.controls.imageUrl.value.trim();
    return raw ? resolveMediaUrl(raw) : '';
  }

  async ngOnInit(): Promise<void> {
    await this.loadMedia();
  }

  async loadMedia(): Promise<void> {
    this.loading.set(true);
    try {
      this.media.set(await this.cms.listMedia());
    } catch {
      this.error.set('Unable to load UI images.');
    } finally {
      this.loading.set(false);
    }
  }

  openAddForm(): void {
    this.editingMedia.set(null);
    this.error.set('');
    this.feedback.set('');
    this.uploadedDataUrl.set(null);
    this.uploadedFileName.set(null);
    const currentFilter = this.activeFilter();
    const defaultPlacement: MediaPlacement =
      currentFilter === 'all' ? 'hero' : currentFilter;
    this.form.reset({
      placement: defaultPlacement,
      title: '',
      altText: '',
      caption: '',
      imageUrl: '',
      displayOrder: 0,
      isPublished: true,
    });
    this.showForm.set(true);
  }

  openEditForm(item: MediaAsset): void {
    this.editingMedia.set(item);
    this.error.set('');
    this.feedback.set('');
    this.uploadedDataUrl.set(null);
    this.uploadedFileName.set(null);
    this.form.reset({
      placement: item.placement,
      title: item.title ?? '',
      altText: item.alt_text ?? '',
      caption: item.caption ?? '',
      imageUrl: item.storage_path,
      displayOrder: item.display_order,
      isPublished: item.is_published,
    });
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingMedia.set(null);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      this.error.set('Image file must be 5 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.uploadedDataUrl.set(reader.result);
        this.uploadedFileName.set(file.name);
      }
    };
    reader.readAsDataURL(file);
  }

  async saveMedia(): Promise<void> {
    this.error.set('');
    this.feedback.set('');

    const raw = this.form.getRawValue();
    const editing = this.editingMedia();

    if (!editing && !this.uploadedDataUrl() && !raw.imageUrl.trim()) {
      this.error.set('Please upload an image file or provide an image URL.');
      return;
    }

    this.saving.set(true);
    try {
      const payload = {
        placement: raw.placement,
        title: raw.title.trim() || null,
        altText: raw.altText.trim() || null,
        caption: raw.caption.trim() || null,
        displayOrder: Number(raw.displayOrder) || 0,
        isPublished: raw.isPublished,
        imageDataUrl: this.uploadedDataUrl() ?? undefined,
        fileName: this.uploadedFileName() ?? undefined,
        imageUrl: !this.uploadedDataUrl() && raw.imageUrl.trim()
          ? raw.imageUrl.trim()
          : undefined,
      };

      if (editing) {
        await this.cms.updateMedia(editing.id, payload);
        this.feedback.set('UI image updated.');
      } else {
        await this.cms.createMedia(payload);
        this.feedback.set('Image added to the UI.');
      }

      this.closeForm();
      await this.loadMedia();
    } catch (err: unknown) {
      const apiErr = err as { error?: { message?: string } };
      this.error.set(apiErr?.error?.message || 'Unable to save UI image.');
    } finally {
      this.saving.set(false);
    }
  }

  async toggleVisibility(item: MediaAsset): Promise<void> {
    this.error.set('');
    this.feedback.set('');
    try {
      await this.cms.updateMedia(item.id, { isPublished: !item.is_published });
      this.feedback.set(
        item.is_published ? 'Image hidden from public UI.' : 'Image is now visible on public UI.',
      );
      await this.loadMedia();
    } catch {
      this.error.set('Unable to update image visibility.');
    }
  }

  async removeMedia(item: MediaAsset): Promise<void> {
    if (!confirm(`Remove "${item.title || item.file_name}" from the UI?`)) {
      return;
    }

    this.error.set('');
    this.feedback.set('');
    try {
      await this.cms.deleteMedia(item.id);
      this.feedback.set('Image removed from UI.');
      await this.loadMedia();
    } catch {
      this.error.set('Unable to remove image.');
    }
  }
}
