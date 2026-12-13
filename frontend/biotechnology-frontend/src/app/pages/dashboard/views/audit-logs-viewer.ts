import { DatePipe, JsonPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  AuditLogEntry,
  CmsService,
} from '../../../core/services/cms.service';

@Component({
  selector: 'app-audit-logs-viewer',
  standalone: true,
  imports: [DatePipe, JsonPipe, FormsModule],
  template: `
    <div class="page-head">
      <div>
        <h1>Security Audit Logs</h1>
        <p>Centre Director oversight: inspect authentication, administrator, staff, research, publication, and image events.</p>
      </div>
      <div class="head-actions">
        <button type="button" class="btn-secondary" (click)="exportCsv()" [disabled]="logs().length === 0">
          Export CSV
        </button>
        <button type="button" class="btn-secondary" (click)="loadLogs()">
          Refresh
        </button>
      </div>
    </div>

    <section class="card filter-bar">
      <input
        type="search"
        [(ngModel)]="search"
        (keyup.enter)="applyFilters()"
        placeholder="Search actor email, action, target ID, or details..."
      />

      <select [(ngModel)]="selectedAction" (change)="applyFilters()">
        <option value="">All Actions</option>
        @for (act of actions(); track act) {
          <option [value]="act">{{ act }}</option>
        }
      </select>

      <select [(ngModel)]="selectedEntityType" (change)="applyFilters()">
        <option value="">All Entity Types</option>
        @for (entity of entityTypes(); track entity) {
          <option [value]="entity">{{ entity }}</option>
        }
      </select>

      <input type="date" [(ngModel)]="fromDate" (change)="applyFilters()" title="From date" />
      <input type="date" [(ngModel)]="toDate" (change)="applyFilters()" title="To date" />

      <button type="button" class="btn-primary" (click)="applyFilters()">Filter</button>
      <button type="button" class="btn-ghost" (click)="resetFilters()">Reset</button>
    </section>

    @if (error()) {
      <div class="alert error">{{ error() }}</div>
    }

    @if (loading()) {
      <div class="card empty">Loading audit logs...</div>
    } @else if (logs().length === 0) {
      <div class="card empty">No audit log entries match your filters.</div>
    } @else {
      <div class="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Target</th>
              <th>IP Address</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            @for (log of logs(); track log.id) {
              <tr>
                <td class="nowrap">{{ log.created_at | date:'medium' }}</td>
                <td>
                  <strong>{{ log.first_name || '' }} {{ log.last_name || '' }}</strong>
                  <small class="sub">{{ log.email || 'System / Anonymous' }}</small>
                </td>
                <td><code>{{ log.action }}</code></td>
                <td>{{ log.entity_type || '—' }} {{ log.entity_id ? '#' + log.entity_id : '' }}</td>
                <td class="nowrap">{{ log.ip_address || '—' }}</td>
                <td><pre>{{ log.details | json }}</pre></td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <div class="pagination-bar">
        <span>
          Showing page {{ page() }} of {{ totalPages() }} ({{ total() }} total events)
        </span>
        <div class="page-buttons">
          <button type="button" class="btn-secondary" [disabled]="page() <= 1" (click)="changePage(page() - 1)">
            Previous
          </button>
          <button type="button" class="btn-secondary" [disabled]="page() >= totalPages()" (click)="changePage(page() + 1)">
            Next
          </button>
        </div>
      </div>
    }
  `,
  styles: [`
    .page-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      margin-bottom: 18px;
      flex-wrap: wrap;
    }
    .page-head h1 { margin: 0; font-size: 24px; }
    .page-head p { margin: 4px 0 0; color: var(--text-secondary); font-size: 13px; }
    .head-actions { display: flex; gap: 8px; }

    .filter-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      padding: 14px;
      margin-bottom: 18px;
      align-items: center;
    }
    .filter-bar input[type="search"] { flex: 1; min-width: 220px; }
    .filter-bar input,
    .filter-bar select {
      padding: 8px 11px;
      border: 1px solid var(--border-strong);
      border-radius: 7px;
      font-size: 12px;
      background: var(--white);
    }

    .alert.error { padding: 12px 16px; border-radius: 8px; margin-bottom: 16px; background: var(--danger-bg); color: var(--danger-text); }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { padding: 12px 14px; text-align: left; border-bottom: 1px solid var(--border-color); vertical-align: top; }
    th { font-size: 11px; text-transform: uppercase; letter-spacing: .5px; color: var(--text-secondary); }
    .nowrap { white-space: nowrap; }
    .sub { display: block; color: var(--text-secondary); font-size: 11px; }
    code { background: var(--surface-slate-100); padding: 2px 6px; border-radius: 4px; color: var(--forest-green); font-weight: 600; }
    pre { margin: 0; font-size: 11px; color: var(--text-slate-600); white-space: pre-wrap; max-width: 300px; }

    .pagination-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 14px;
      font-size: 12px;
      color: var(--text-secondary);
      flex-wrap: wrap;
      gap: 10px;
    }
    .page-buttons { display: flex; gap: 8px; }

    .btn-secondary, .btn-ghost {
      padding: 8px 14px;
      border-radius: 7px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-secondary { border: 1px solid var(--border-strong); background: var(--white); color: var(--text-slate-800); }
    .btn-secondary:disabled { opacity: .5; cursor: not-allowed; }
    .btn-ghost { border: none; background: transparent; color: var(--text-secondary); }
    .empty { padding: 28px; text-align: center; color: var(--text-secondary); }
  `],
})
export class AuditLogsViewer implements OnInit {
  private readonly cms = inject(CmsService);

  readonly logs = signal<AuditLogEntry[]>([]);
  readonly actions = signal<string[]>([]);
  readonly entityTypes = signal<string[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly total = signal(0);

  search = '';
  selectedAction = '';
  selectedEntityType = '';
  fromDate = '';
  toDate = '';

  async ngOnInit(): Promise<void> {
    await this.loadLogs();
  }

  async loadLogs(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const response = await this.cms.listAuditLogs({
        page: this.page(),
        limit: 25,
        action: this.selectedAction || undefined,
        entityType: this.selectedEntityType || undefined,
        search: this.search.trim() || undefined,
        fromDate: this.fromDate || undefined,
        toDate: this.toDate || undefined,
      });

      this.logs.set(response.logs);
      this.total.set(response.pagination.total);
      this.totalPages.set(response.pagination.totalPages);
      this.actions.set(response.facets.actions);
      this.entityTypes.set(response.facets.entityTypes);
    } catch {
      this.error.set('Unable to load audit logs.');
    } finally {
      this.loading.set(false);
    }
  }

  async applyFilters(): Promise<void> {
    this.page.set(1);
    await this.loadLogs();
  }

  async resetFilters(): Promise<void> {
    this.search = '';
    this.selectedAction = '';
    this.selectedEntityType = '';
    this.fromDate = '';
    this.toDate = '';
    this.page.set(1);
    await this.loadLogs();
  }

  async changePage(nextPage: number): Promise<void> {
    if (nextPage < 1 || nextPage > this.totalPages()) return;
    this.page.set(nextPage);
    await this.loadLogs();
  }

  exportCsv(): void {
    const rows = this.logs();
    if (rows.length === 0) return;

    const escape = (val: unknown) => {
      const str = String(val ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };

    const header = ['ID', 'Timestamp', 'Actor', 'Email', 'Action', 'Entity Type', 'Entity ID', 'IP Address', 'Details'];
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [
          escape(r.id),
          escape(r.created_at),
          escape(`${r.first_name ?? ''} ${r.last_name ?? ''}`.trim()),
          escape(r.email ?? ''),
          escape(r.action),
          escape(r.entity_type ?? ''),
          escape(r.entity_id ?? ''),
          escape(r.ip_address ?? ''),
          escape(r.details ? JSON.stringify(r.details) : ''),
        ].join(','),
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit-logs-page-${this.page()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
