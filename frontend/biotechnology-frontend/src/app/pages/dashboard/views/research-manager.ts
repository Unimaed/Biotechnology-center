import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import {
  CmsService,
  ResearchProject,
  ResearchStatus,
  StaffMember,
} from '../../../core/services/cms.service';
import { resolveMediaUrl } from '../../../core/services/media-url';

@Component({
  selector: 'app-research-manager',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="page-head">
      <div>
        <h1>Research Projects</h1>
        <p>Add, edit, publish, and manage Centre biotechnology research projects and funded activities.</p>
      </div>
      <button type="button" class="btn-primary" (click)="openCreateForm()">
        + Add Research Project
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
          <h2>{{ editingProject() ? 'Edit Research Project' : 'New Research Project' }}</h2>
          <button type="button" class="btn-ghost" (click)="closeForm()">Cancel</button>
        </div>

        <form [formGroup]="form" (ngSubmit)="saveProject()" class="project-form">
          <div class="form-grid">
            <label class="full-col">
              Project Title *
              <input type="text" formControlName="title" placeholder="e.g. Micropropagation Protocol for Acacia senegal" />
            </label>

            <label>
              Status
              <select formControlName="status">
                <option value="planned">Planned</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="suspended">Suspended</option>
              </select>
            </label>

            <label>
              Lead Researcher
              <select formControlName="leadStaffId">
                <option [ngValue]="null">— Unassigned —</option>
                @for (member of staff(); track member.id) {
                  <option [ngValue]="member.id">
                    {{ member.first_name }} {{ member.last_name }}
                  </option>
                }
              </select>
            </label>

            <label>
              Funding Source / Grant
              <input type="text" formControlName="fundingSource" placeholder="e.g. NRF-Funded, NEDC-MCRP, TETFund" />
            </label>

            <label>
              Display Order
              <input type="number" min="0" formControlName="displayOrder" />
            </label>

            <label>
              Start Date
              <input type="date" formControlName="startDate" />
            </label>

            <label>
              End Date
              <input type="date" formControlName="endDate" />
            </label>
          </div>

          <label>
            Short Summary
            <textarea rows="2" formControlName="summary" placeholder="Concise overview shown on project cards..."></textarea>
          </label>

          <label>
            Full Description
            <textarea rows="4" formControlName="description" placeholder="Objectives, methodology, and expected impact..."></textarea>
          </label>

          <div class="cover-row">
            <div class="cover-preview">
              @if (coverPreviewUrl()) {
                <img [src]="coverPreviewUrl()" alt="Cover preview" />
              } @else {
                <span>No cover image</span>
              }
            </div>

            <div class="cover-controls">
              <label>
                Upload Cover Image (JPG, PNG, WebP, max 5 MB)
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" (change)="onCoverSelected($event)" />
              </label>
              <label>
                Or Cover Image URL / Asset Path
                <input type="text" formControlName="coverImageUrl" placeholder="/images/Slide8.jpg or https://..." />
              </label>
              @if (coverPreviewUrl()) {
                <button type="button" class="btn-link danger" (click)="clearCover()">
                  Remove cover image
                </button>
              }
            </div>
          </div>

          <label class="checkbox-field">
            <input type="checkbox" formControlName="isPublished" />
            <span>Publish on public website</span>
          </label>

          <div class="form-actions">
            <button type="button" class="btn-secondary" (click)="closeForm()">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="saving()">
              {{ saving() ? 'Saving...' : (editingProject() ? 'Save Changes' : 'Create Project') }}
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
        placeholder="Search projects by title, funding source, or lead researcher..."
      />

      <select [value]="statusFilter()" (change)="statusFilter.set($any($event.target).value)">
        <option value="all">All Statuses ({{ projects().length }})</option>
        <option value="ongoing">Ongoing</option>
        <option value="planned">Planned</option>
        <option value="completed">Completed</option>
        <option value="suspended">Suspended</option>
      </select>
    </section>

    @if (loading()) {
      <div class="card empty-state">Loading research projects...</div>
    } @else if (filteredProjects().length === 0) {
      <div class="card empty-state">
        No research projects match your filter. Click "+ Add Research Project" to create one.
      </div>
    } @else {
      <div class="projects-grid">
        @for (project of filteredProjects(); track project.id) {
          <article class="card project-card">
            @if (project.cover_image_url) {
              <div class="project-cover">
                <img [src]="mediaUrl(project.cover_image_url)" [alt]="project.title" />
              </div>
            }

            <div class="project-body">
              <div class="badge-row">
                <span class="status-badge" [class]="project.status">{{ project.status }}</span>
                <span class="vis-badge" [class.published]="project.is_published">
                  {{ project.is_published ? 'Published' : 'Draft' }}
                </span>
              </div>

              <h3>{{ project.title }}</h3>

              @if (project.funding_source) {
                <span class="funding-chip">{{ project.funding_source }}</span>
              }

              @if (project.summary || project.description) {
                <p class="summary">{{ project.summary || project.description }}</p>
              }

              <div class="meta-line">
                @if (project.lead_staff_name) {
                  <span>Lead: {{ project.lead_staff_name }}</span>
                }
                @if (project.start_date || project.end_date) {
                  <span>{{ project.start_date || '—' }} to {{ project.end_date || 'Present' }}</span>
                }
              </div>

              <div class="card-actions">
                <button type="button" class="btn-secondary" (click)="openEditForm(project)">
                  Edit
                </button>
                <button type="button" class="btn-secondary" (click)="togglePublish(project)">
                  {{ project.is_published ? 'Unpublish' : 'Publish' }}
                </button>
                <button type="button" class="btn-danger" (click)="removeProject(project)">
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

    .project-form { display: flex; flex-direction: column; gap: 16px; }
    .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    .full-col { grid-column: 1 / -1; }

    label { display: flex; flex-direction: column; gap: 6px; font-size: 12px; font-weight: 600; color: var(--text-slate-700); }
    input[type="text"], input[type="number"], input[type="date"], input[type="search"], select, textarea {
      padding: 10px 12px;
      border: 1px solid var(--border-strong);
      border-radius: 8px;
      background: var(--white);
      font-size: 13px;
    }
    .checkbox-field { flex-direction: row; align-items: center; gap: 8px; }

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

    .form-actions { display: flex; justify-content: flex-end; gap: 10px; }

    .toolbar { display: flex; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
    .toolbar input { flex: 1; min-width: 240px; }

    .projects-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
    .project-card { overflow: hidden; display: flex; flex-direction: column; }
    .project-cover { height: 180px; background: var(--border-color); }
    .project-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .project-body { padding: 18px; display: flex; flex-direction: column; gap: 10px; flex: 1; }

    .badge-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .status-badge, .vis-badge {
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
    }
    .status-badge.ongoing { background: var(--primary-blue-pale); color: var(--primary-blue-deep); }
    .status-badge.completed { background: var(--forest-green-light); color: var(--forest-green); }
    .status-badge.planned { background: var(--amber-bg); color: var(--amber-text); }
    .status-badge.suspended { background: var(--danger-soft); color: var(--danger-text); }
    .vis-badge { background: var(--surface-slate-100); color: var(--text-slate-600); }
    .vis-badge.published { background: var(--forest-green-light); color: var(--forest-green); }

    .project-body h3 { margin: 0; font-size: 16px; line-height: 1.4; }
    .funding-chip {
      align-self: flex-start;
      padding: 3px 9px;
      border-radius: 6px;
      background: var(--primary-blue-light);
      color: var(--primary-blue-dark);
      font-size: 11px;
      font-weight: 600;
    }
    .summary { margin: 0; font-size: 13px; color: var(--text-slate-600); line-height: 1.5; }
    .meta-line { display: flex; flex-wrap: wrap; gap: 12px; font-size: 12px; color: var(--text-secondary); }

    .card-actions { display: flex; gap: 8px; margin-top: auto; padding-top: 6px; }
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

    @media (max-width: 850px) {
      .form-grid, .projects-grid { grid-template-columns: 1fr; }
    }
  `],
})
export class ResearchManager implements OnInit {
  private readonly cms = inject(CmsService);
  private readonly fb = inject(FormBuilder);

  readonly projects = signal<ResearchProject[]>([]);
  readonly staff = signal<StaffMember[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly editingProject = signal<ResearchProject | null>(null);
  readonly error = signal('');
  readonly feedback = signal('');
  readonly searchTerm = signal('');
  readonly statusFilter = signal<'all' | ResearchStatus>('all');

  readonly uploadedCoverDataUrl = signal<string | null>(null);
  readonly uploadedCoverFileName = signal<string | null>(null);
  readonly clearExistingCover = signal(false);

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    status: ['ongoing' as ResearchStatus],
    leadStaffId: [null as number | null],
    fundingSource: [''],
    startDate: [''],
    endDate: [''],
    summary: [''],
    description: [''],
    coverImageUrl: [''],
    displayOrder: [0],
    isPublished: [true],
  });

  readonly filteredProjects = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();

    return this.projects().filter((item) => {
      if (status !== 'all' && item.status !== status) return false;
      if (!query) return true;

      const haystack = [
        item.title,
        item.summary,
        item.funding_source,
        item.lead_staff_name,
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

  coverPreviewUrl(): string {
    if (this.clearExistingCover()) return '';
    if (this.uploadedCoverDataUrl()) return this.uploadedCoverDataUrl()!;
    const raw = this.form.controls.coverImageUrl.value.trim();
    return raw ? resolveMediaUrl(raw) : '';
  }

  async ngOnInit(): Promise<void> {
    await this.loadData();
  }

  async loadData(): Promise<void> {
    this.loading.set(true);
    try {
      const [projects, staff] = await Promise.all([
        this.cms.listResearchProjects(),
        this.cms.listStaff(),
      ]);
      this.projects.set(projects);
      this.staff.set(staff);
    } catch {
      this.error.set('Unable to load research projects.');
    } finally {
      this.loading.set(false);
    }
  }

  openCreateForm(): void {
    this.editingProject.set(null);
    this.error.set('');
    this.feedback.set('');
    this.uploadedCoverDataUrl.set(null);
    this.uploadedCoverFileName.set(null);
    this.clearExistingCover.set(false);
    this.form.reset({
      title: '',
      status: 'ongoing',
      leadStaffId: null,
      fundingSource: '',
      startDate: '',
      endDate: '',
      summary: '',
      description: '',
      coverImageUrl: '',
      displayOrder: 0,
      isPublished: true,
    });
    this.showForm.set(true);
  }

  openEditForm(project: ResearchProject): void {
    this.editingProject.set(project);
    this.error.set('');
    this.feedback.set('');
    this.uploadedCoverDataUrl.set(null);
    this.uploadedCoverFileName.set(null);
    this.clearExistingCover.set(false);
    this.form.reset({
      title: project.title,
      status: project.status,
      leadStaffId: project.lead_staff_id,
      fundingSource: project.funding_source ?? '',
      startDate: project.start_date ?? '',
      endDate: project.end_date ?? '',
      summary: project.summary ?? '',
      description: project.description ?? '',
      coverImageUrl: project.cover_image_url ?? '',
      displayOrder: project.display_order,
      isPublished: project.is_published,
    });
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingProject.set(null);
  }

  onCoverSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      this.error.set('Cover image must be 5 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.uploadedCoverDataUrl.set(reader.result);
        this.uploadedCoverFileName.set(file.name);
        this.clearExistingCover.set(false);
      }
    };
    reader.readAsDataURL(file);
  }

  clearCover(): void {
    this.uploadedCoverDataUrl.set(null);
    this.uploadedCoverFileName.set(null);
    this.form.controls.coverImageUrl.setValue('');
    this.clearExistingCover.set(true);
  }

  async saveProject(): Promise<void> {
    this.error.set('');
    this.feedback.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please provide a valid project title.');
      return;
    }

    const raw = this.form.getRawValue();
    this.saving.set(true);

    try {
      const payload = {
        title: raw.title.trim(),
        status: raw.status,
        leadStaffId: raw.leadStaffId,
        fundingSource: raw.fundingSource.trim() || null,
        startDate: raw.startDate || null,
        endDate: raw.endDate || null,
        summary: raw.summary.trim() || null,
        description: raw.description.trim() || null,
        coverImageUrl: this.clearExistingCover() ? null : raw.coverImageUrl.trim() || null,
        coverImageDataUrl: this.uploadedCoverDataUrl() ?? undefined,
        coverImageFileName: this.uploadedCoverFileName() ?? undefined,
        clearCoverImage: this.clearExistingCover() || undefined,
        displayOrder: Number(raw.displayOrder) || 0,
        isPublished: raw.isPublished,
      };

      const target = this.editingProject();
      if (target) {
        await this.cms.updateResearchProject(target.id, payload);
        this.feedback.set('Research project updated.');
      } else {
        await this.cms.createResearchProject(payload);
        this.feedback.set('Research project created.');
      }

      this.closeForm();
      await this.loadData();
    } catch (err: unknown) {
      const apiErr = err as { error?: { message?: string } };
      this.error.set(apiErr?.error?.message || 'Unable to save research project.');
    } finally {
      this.saving.set(false);
    }
  }

  async togglePublish(project: ResearchProject): Promise<void> {
    this.error.set('');
    this.feedback.set('');
    try {
      await this.cms.updateResearchProject(project.id, {
        isPublished: !project.is_published,
      });
      this.feedback.set(
        project.is_published ? 'Project set to draft.' : 'Project published to public site.',
      );
      await this.loadData();
    } catch {
      this.error.set('Unable to update publication status.');
    }
  }

  async removeProject(project: ResearchProject): Promise<void> {
    if (!confirm(`Delete research project "${project.title}"?`)) {
      return;
    }

    this.error.set('');
    this.feedback.set('');
    try {
      await this.cms.deleteResearchProject(project.id);
      this.feedback.set('Research project deleted.');
      await this.loadData();
    } catch {
      this.error.set('Unable to delete research project.');
    }
  }
}
