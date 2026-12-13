import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import {
  CmsService,
  Publication,
} from '../../../core/services/cms.service';

@Component({
  selector: 'app-publications-manager',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="page-head">
      <div>
        <h1>Publications</h1>
        <p>Manage journal articles, conference papers, monographs, and Centre research publications.</p>
      </div>
      <button type="button" class="btn-primary" (click)="openCreateForm()">
        + Add Publication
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
          <h2>{{ editingPublication() ? 'Edit Publication' : 'Add Publication' }}</h2>
          <button type="button" class="btn-ghost" (click)="closeForm()">Cancel</button>
        </div>

        <form [formGroup]="form" (ngSubmit)="savePublication()" class="pub-form">
          <div class="form-grid">
            <label class="full-col">
              Title *
              <input type="text" formControlName="title" placeholder="Full title of the research paper or publication" />
            </label>

            <label class="full-col">
              Authors
              <input type="text" formControlName="authors" placeholder="e.g. M. B. Abubakar, A. Ibrahim, et al." />
            </label>

            <label>
              Publication Type
              <select formControlName="publicationType">
                <option value="Journal Article">Journal Article</option>
                <option value="Conference Paper">Conference Paper</option>
                <option value="Book Chapter">Book Chapter</option>
                <option value="Technical Report">Technical Report</option>
                <option value="Thesis / Dissertation">Thesis / Dissertation</option>
              </select>
            </label>

            <label>
              Publication Date
              <input type="date" formControlName="publicationDate" />
            </label>

            <label>
              Journal / Publisher
              <input type="text" formControlName="journalOrPublisher" placeholder="e.g. African Journal of Biotechnology" />
            </label>

            <label>
              DOI
              <input type="text" formControlName="doi" placeholder="e.g. 10.5897/AJB..." />
            </label>

            <label class="full-col">
              External URL (full paper / publisher link)
              <input type="url" formControlName="externalUrl" placeholder="https://..." />
            </label>
          </div>

          <label>
            Abstract
            <textarea rows="4" formControlName="abstract" placeholder="Summary of findings and methodology..."></textarea>
          </label>

          <label class="checkbox-field">
            <input type="checkbox" formControlName="isPublished" />
            <span>Publish on public website</span>
          </label>

          <div class="form-actions">
            <button type="button" class="btn-secondary" (click)="closeForm()">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="saving()">
              {{ saving() ? 'Saving...' : (editingPublication() ? 'Save Changes' : 'Add Publication') }}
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
        placeholder="Search by title, authors, journal, or DOI..."
      />

      <select [value]="publishFilter()" (change)="publishFilter.set($any($event.target).value)">
        <option value="all">All Publications ({{ publications().length }})</option>
        <option value="published">Published Only</option>
        <option value="draft">Drafts / Hidden</option>
      </select>
    </section>

    @if (loading()) {
      <div class="card empty-state">Loading publications...</div>
    } @else if (filteredPublications().length === 0) {
      <div class="card empty-state">
        No publications match your filter. Click "+ Add Publication" to add one.
      </div>
    } @else {
      <div class="pub-list">
        @for (pub of filteredPublications(); track pub.id) {
          <article class="card pub-card">
            <div class="pub-top">
              <div class="pub-tags">
                @if (pub.publication_type) {
                  <span class="type-chip">{{ pub.publication_type }}</span>
                }
                @if (pub.publication_date) {
                  <span class="date-chip">{{ pub.publication_date }}</span>
                }
              </div>

              <span class="vis-badge" [class.published]="pub.is_published">
                {{ pub.is_published ? 'Published' : 'Draft' }}
              </span>
            </div>

            <h3>{{ pub.title }}</h3>

            @if (pub.authors) {
              <p class="authors">{{ pub.authors }}</p>
            }

            @if (pub.journal_or_publisher || pub.doi) {
              <p class="venue">
                @if (pub.journal_or_publisher) {
                  <strong>{{ pub.journal_or_publisher }}</strong>
                }
                @if (pub.doi) {
                  <span> · DOI: {{ pub.doi }}</span>
                }
              </p>
            }

            @if (pub.abstract) {
              <p class="abstract">{{ pub.abstract }}</p>
            }

            <div class="card-actions">
              @if (pub.external_url) {
                <a class="btn-secondary link-btn" [href]="pub.external_url" target="_blank" rel="noopener noreferrer">
                  Open Link ↗
                </a>
              }
              <button type="button" class="btn-secondary" (click)="openEditForm(pub)">
                Edit
              </button>
              <button type="button" class="btn-secondary" (click)="togglePublish(pub)">
                {{ pub.is_published ? 'Unpublish' : 'Publish' }}
              </button>
              <button type="button" class="btn-danger" (click)="removePublication(pub)">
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

    .alert { padding: 12px 16px; border-radius: 8px; margin-bottom: 16px; font-size: 13px; }
    .alert.success { background: var(--forest-green-light); color: var(--forest-green); border: 1px solid var(--success-border); }
    .alert.error { background: var(--danger-bg); color: var(--danger-text); border: 1px solid var(--danger-border); }

    .form-panel { padding: 24px; margin-bottom: 24px; }
    .form-panel-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .form-panel-header h2 { margin: 0; font-size: 18px; }

    .pub-form { display: flex; flex-direction: column; gap: 16px; }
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

    .toolbar { display: flex; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
    .toolbar input { flex: 1; min-width: 240px; }

    .pub-list { display: flex; flex-direction: column; gap: 14px; }
    .pub-card { padding: 20px; display: flex; flex-direction: column; gap: 8px; }
    .pub-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
    .pub-tags { display: flex; gap: 8px; align-items: center; }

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

    .pub-card h3 { margin: 4px 0 0; font-size: 17px; line-height: 1.4; }
    .authors { margin: 0; font-size: 13px; color: var(--text-slate-700); font-weight: 600; }
    .venue { margin: 0; font-size: 12px; color: var(--text-secondary); }
    .abstract { margin: 4px 0 0; font-size: 13px; color: var(--text-slate-600); line-height: 1.5; }

    .card-actions { display: flex; gap: 8px; padding-top: 8px; flex-wrap: wrap; }
    .btn-secondary, .btn-danger, .btn-ghost {
      padding: 8px 14px;
      border-radius: 7px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-secondary { background: var(--white); border: 1px solid var(--border-strong); color: var(--text-slate-800); }
    .link-btn { text-decoration: none; display: inline-flex; align-items: center; }
    .btn-danger { background: var(--white); border: 1px solid var(--danger-border-strong); color: var(--danger-strong); }
    .btn-ghost { background: transparent; border: none; color: var(--text-secondary); }
    .empty-state { padding: 30px; text-align: center; color: var(--text-secondary); }

    @media (max-width: 750px) { .form-grid { grid-template-columns: 1fr; } }
  `],
})
export class PublicationsManager implements OnInit {
  private readonly cms = inject(CmsService);
  private readonly fb = inject(FormBuilder);

  readonly publications = signal<Publication[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly editingPublication = signal<Publication | null>(null);
  readonly error = signal('');
  readonly feedback = signal('');
  readonly searchTerm = signal('');
  readonly publishFilter = signal<'all' | 'published' | 'draft'>('all');

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    authors: [''],
    publicationType: ['Journal Article'],
    journalOrPublisher: [''],
    doi: [''],
    externalUrl: [''],
    abstract: [''],
    publicationDate: [''],
    isPublished: [true],
  });

  readonly filteredPublications = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const filter = this.publishFilter();

    return this.publications().filter((item) => {
      if (filter === 'published' && !item.is_published) return false;
      if (filter === 'draft' && item.is_published) return false;
      if (!query) return true;

      const haystack = [
        item.title,
        item.authors,
        item.journal_or_publisher,
        item.doi,
        item.publication_type,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  });

  async ngOnInit(): Promise<void> {
    await this.loadPublications();
  }

  async loadPublications(): Promise<void> {
    this.loading.set(true);
    try {
      this.publications.set(await this.cms.listPublications());
    } catch {
      this.error.set('Unable to load publications.');
    } finally {
      this.loading.set(false);
    }
  }

  openCreateForm(): void {
    this.editingPublication.set(null);
    this.error.set('');
    this.feedback.set('');
    this.form.reset({
      title: '',
      authors: '',
      publicationType: 'Journal Article',
      journalOrPublisher: '',
      doi: '',
      externalUrl: '',
      abstract: '',
      publicationDate: '',
      isPublished: true,
    });
    this.showForm.set(true);
  }

  openEditForm(pub: Publication): void {
    this.editingPublication.set(pub);
    this.error.set('');
    this.feedback.set('');
    this.form.reset({
      title: pub.title,
      authors: pub.authors ?? '',
      publicationType: pub.publication_type ?? 'Journal Article',
      journalOrPublisher: pub.journal_or_publisher ?? '',
      doi: pub.doi ?? '',
      externalUrl: pub.external_url ?? '',
      abstract: pub.abstract ?? '',
      publicationDate: pub.publication_date ?? '',
      isPublished: pub.is_published,
    });
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingPublication.set(null);
  }

  async savePublication(): Promise<void> {
    this.error.set('');
    this.feedback.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please provide a valid publication title.');
      return;
    }

    const raw = this.form.getRawValue();
    this.saving.set(true);

    try {
      const payload = {
        title: raw.title.trim(),
        authors: raw.authors.trim() || null,
        publicationType: raw.publicationType.trim() || null,
        journalOrPublisher: raw.journalOrPublisher.trim() || null,
        doi: raw.doi.trim() || null,
        externalUrl: raw.externalUrl.trim() || null,
        abstract: raw.abstract.trim() || null,
        publicationDate: raw.publicationDate || null,
        isPublished: raw.isPublished,
      };

      const target = this.editingPublication();
      if (target) {
        await this.cms.updatePublication(target.id, payload);
        this.feedback.set('Publication updated.');
      } else {
        await this.cms.createPublication(payload);
        this.feedback.set('Publication added.');
      }

      this.closeForm();
      await this.loadPublications();
    } catch (err: unknown) {
      const apiErr = err as { error?: { message?: string } };
      this.error.set(apiErr?.error?.message || 'Unable to save publication.');
    } finally {
      this.saving.set(false);
    }
  }

  async togglePublish(pub: Publication): Promise<void> {
    this.error.set('');
    this.feedback.set('');
    try {
      await this.cms.updatePublication(pub.id, { isPublished: !pub.is_published });
      this.feedback.set(
        pub.is_published ? 'Publication hidden from public site.' : 'Publication published.',
      );
      await this.loadPublications();
    } catch {
      this.error.set('Unable to update publication status.');
    }
  }

  async removePublication(pub: Publication): Promise<void> {
    if (!confirm(`Delete publication "${pub.title}"?`)) {
      return;
    }

    this.error.set('');
    this.feedback.set('');
    try {
      await this.cms.deletePublication(pub.id);
      this.feedback.set('Publication deleted.');
      await this.loadPublications();
    } catch {
      this.error.set('Unable to delete publication.');
    }
  }
}
