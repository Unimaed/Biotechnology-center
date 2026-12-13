import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../../core/auth/auth.service';
import {
  CmsService,
  DashboardOverviewStats,
} from '../../../core/services/cms.service';

interface OverviewCard {
  id: string;
  title: string;
  description: string;
  icon: string;
  route?: string;
  status: string;
  isLive: boolean;
  superAdminOnly?: boolean;
  metric?: string;
}

@Component({
  selector: 'app-dashboard-overview',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="welcome-banner">
      <div>
        <span class="eyebrow">
          {{ auth.isSuperAdmin() ? 'CENTRE DIRECTOR CONSOLE' : 'INTERNAL ADMINISTRATION' }}
        </span>
        <h1>Welcome back, {{ auth.displayName() }}</h1>
        <p>
          Manage the Centre's website content, staff profiles, UI images,
          and institutional information from one dynamic platform.
        </p>
      </div>

      <div class="welcome-icon">🧬</div>
    </div>

    @if (auth.admin(); as admin) {
      <section class="account-panel">
        <div class="account-avatar">
          {{ auth.isSuperAdmin() ? 'CD' : 'AD' }}
        </div>

        <div class="account-details">
          <strong>{{ auth.displayName() }}</strong>
          <span>
            {{ admin.email }} ·
            {{ auth.isSuperAdmin() ? 'Centre Director (Super Admin)' : 'Administrator' }}
          </span>
        </div>

        <span class="account-status">Active session</span>
      </section>
    }

    @if (error()) {
      <div class="inline-alert">{{ error() }}</div>
    }

    <div class="stats-row">
      <div class="stat-box">
        <span class="stat-label">Published Staff</span>
        <strong>{{ stats()?.staffPublished ?? '—' }}</strong>
        <small>{{ stats()?.staffTotal ?? 0 }} total profiles</small>
      </div>

      <div class="stat-box">
        <span class="stat-label">Hero Slides</span>
        <strong>{{ stats()?.heroPublished ?? '—' }}</strong>
        <small>Active on homepage</small>
      </div>

      <div class="stat-box">
        <span class="stat-label">Gallery Images</span>
        <strong>{{ stats()?.galleryPublished ?? '—' }}</strong>
        <small>{{ stats()?.mediaTotal ?? 0 }} total UI images</small>
      </div>

      <div class="stat-box">
        <span class="stat-label">Research Projects</span>
        <strong>{{ stats()?.researchPublished ?? '—' }}</strong>
        <small>{{ stats()?.researchTotal ?? 0 }} total projects</small>
      </div>

      <div class="stat-box">
        <span class="stat-label">Publications</span>
        <strong>{{ stats()?.publicationsPublished ?? '—' }}</strong>
        <small>{{ stats()?.publicationsTotal ?? 0 }} total papers</small>
      </div>

      @if (auth.isSuperAdmin()) {
        <div class="stat-box stat-director">
          <span class="stat-label">Administrators</span>
          <strong>{{ stats()?.activeAdministrators ?? '—' }}</strong>
          <small>{{ stats()?.administratorsTotal ?? 0 }} accounts · {{ stats()?.auditLogsTotal ?? 0 }} logs</small>
        </div>
      }
    </div>

    <div class="section-heading">
      <div>
        <h2>Centre Management</h2>
        <p>Select an active module below to update live website content.</p>
      </div>
    </div>

    <div class="module-grid">
      @for (module of visibleModules(); track module.id) {
        @if (module.isLive && module.route) {
          <a class="module-card module-live" [routerLink]="module.route">
            <div class="module-top">
              <span class="module-icon">{{ module.icon }}</span>
              @if (module.metric) {
                <span class="module-metric">{{ module.metric }}</span>
              }
            </div>
            <h3>{{ module.title }}</h3>
            <p>{{ module.description }}</p>
            <span class="module-status live">{{ module.status }} →</span>
          </a>
        } @else {
          <article class="module-card">
            <div class="module-top">
              <span class="module-icon">{{ module.icon }}</span>
            </div>
            <h3>{{ module.title }}</h3>
            <p>{{ module.description }}</p>
            <span class="module-status">{{ module.status }}</span>
          </article>
        }
      }
    </div>

    @if (auth.isSuperAdmin()) {
      <section class="director-notice">
        <div class="notice-icon">🛡️</div>
        <div>
          <h3>Centre Director Access</h3>
          <p>
            You have full super-administrator privileges, including managing
            staff administrator accounts, resetting credentials, and reviewing
            security audit logs.
          </p>
        </div>
      </section>
    }
  `,
  styles: [`
    .welcome-banner {
      background: linear-gradient(110deg, var(--forest-green), var(--primary-blue));
      border-radius: 14px;
      color: var(--white);
      padding: 32px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
    }
    .welcome-banner .eyebrow {
      color: var(--university-yellow);
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1.5px;
    }
    .welcome-banner h1 {
      color: var(--white);
      font-size: 28px;
      margin: 8px 0;
    }
    .welcome-banner p {
      max-width: 620px;
      margin: 0;
      font-size: 14px;
      color: var(--primary-blue-tint);
    }
    .welcome-icon { font-size: 60px; }

    .account-panel {
      margin: 20px 0 22px;
      background: var(--white);
      border: 1px solid var(--border-color);
      border-radius: 11px;
      padding: 16px 20px;
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .account-avatar {
      width: 43px;
      height: 43px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: var(--primary-blue-light);
      color: var(--primary-blue-dark);
      font-weight: 800;
    }
    .account-details {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .account-details strong { font-size: 13px; }
    .account-details span { color: var(--text-secondary); font-size: 12px; }
    .account-status {
      margin-left: auto;
      color: var(--forest-green);
      font-size: 11px;
      font-weight: 700;
    }

    .inline-alert {
      margin-bottom: 18px;
      padding: 12px 16px;
      border-radius: 8px;
      background: var(--danger-bg);
      border: 1px solid var(--danger-border);
      color: var(--danger-text);
      font-size: 13px;
    }

    .stats-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 14px;
      margin-bottom: 28px;
    }
    .stat-box {
      background: var(--white);
      border: 1px solid var(--border-color);
      border-radius: 11px;
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .stat-box.stat-director {
      border-color: var(--success-border);
      background: var(--forest-green-tint);
    }
    .stat-label {
      font-size: 11px;
      font-weight: 700;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: .5px;
    }
    .stat-box strong {
      font-size: 26px;
      color: var(--forest-green);
    }
    .stat-box small {
      font-size: 12px;
      color: var(--text-secondary);
    }

    .section-heading { margin-bottom: 16px; }
    .section-heading h2 { margin: 0; font-size: 20px; }
    .section-heading p { margin: 4px 0 0; color: var(--text-secondary); font-size: 13px; }

    .module-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 18px;
    }
    .module-card {
      display: block;
      background: var(--white);
      border: 1px solid var(--border-color);
      border-radius: 11px;
      padding: 22px;
      min-height: 185px;
      color: inherit;
      text-decoration: none;
      transition: transform .2s, box-shadow .2s, border-color .2s;
    }
    .module-card.module-live {
      border-color: var(--primary-blue-soft);
      cursor: pointer;
    }
    .module-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 8px 25px rgba(0, 75, 110, .09);
    }
    .module-card.module-live:hover {
      border-color: var(--primary-blue);
    }
    .module-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .module-icon { font-size: 27px; }
    .module-metric {
      font-size: 11px;
      font-weight: 700;
      color: var(--primary-blue-dark);
      background: var(--primary-blue-light);
      padding: 3px 9px;
      border-radius: 999px;
    }
    .module-card h3 { font-size: 15px; margin: 13px 0 6px; }
    .module-card p {
      color: var(--text-secondary);
      font-size: 12px;
      line-height: 1.6;
      min-height: 40px;
    }
    .module-status {
      display: inline-block;
      margin-top: 8px;
      padding: 4px 10px;
      border-radius: 20px;
      background: var(--warning-bg);
      color: var(--warning-text);
      font-size: 11px;
      font-weight: 700;
    }
    .module-status.live {
      background: var(--forest-green-light);
      color: var(--forest-green);
    }

    .director-notice {
      display: flex;
      gap: 15px;
      align-items: center;
      margin-top: 25px;
      padding: 20px;
      background: var(--forest-green-light);
      border: 1px solid var(--success-border);
      border-radius: 10px;
    }
    .notice-icon { font-size: 30px; }
    .director-notice h3 { margin: 0 0 5px; font-size: 14px; }
    .director-notice p { margin: 0; color: var(--forest-green-text); font-size: 12px; }

    @media (max-width: 1050px) {
      .module-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 700px) {
      .module-grid { grid-template-columns: 1fr; }
      .welcome-banner { padding: 22px; }
      .welcome-banner h1 { font-size: 22px; }
    }
  `],
})
export class DashboardOverview implements OnInit {
  readonly auth = inject(AuthService);
  private readonly cms = inject(CmsService);

  readonly stats = signal<DashboardOverviewStats | null>(null);
  readonly error = signal('');

  readonly visibleModules = computed<OverviewCard[]>(() => {
    const s = this.stats();
    const isSuperAdmin = this.auth.isSuperAdmin();

    const cards: OverviewCard[] = [
      {
        id: 'staff',
        title: 'Staff & Researchers',
        description: 'Add, edit, publish, and manage Centre personnel and researcher profiles.',
        icon: '👥',
        route: '/dashboard/staff',
        status: 'Manage Staff',
        isLive: true,
        metric: s ? `${s.staffPublished}/${s.staffTotal} published` : undefined,
      },
      {
        id: 'media',
        title: 'UI Images & Gallery',
        description: 'Upload, add, reorder, or remove images across the homepage slideshow and gallery.',
        icon: '🖼️',
        route: '/dashboard/media',
        status: 'Manage Images',
        isLive: true,
        metric: s ? `${s.mediaTotal} images` : undefined,
      },
      {
        id: 'administrators',
        title: 'Administrator Accounts',
        description: 'Create staff admin accounts, deactivate access, and reset temporary passwords.',
        icon: '⚙️',
        route: '/dashboard/administrators',
        status: 'Manage Admins',
        isLive: true,
        superAdminOnly: true,
        metric: s?.administratorsTotal !== undefined ? `${s.administratorsTotal} accounts` : undefined,
      },
      {
        id: 'audit-logs',
        title: 'Security Audit Logs',
        description: 'Inspect authentication, staff updates, image changes, and security events.',
        icon: '📋',
        route: '/dashboard/audit-logs',
        status: 'View Logs',
        isLive: true,
        superAdminOnly: true,
        metric: s?.auditLogsTotal !== undefined ? `${s.auditLogsTotal} events` : undefined,
      },
      {
        id: 'research',
        title: 'Research Projects',
        description: 'Manage biotechnology research projects, grants, lead researchers, and status.',
        icon: '🔬',
        route: '/dashboard/research',
        status: 'Manage Research',
        isLive: true,
        metric: s ? `${s.researchPublished}/${s.researchTotal} published` : undefined,
      },
      {
        id: 'publications',
        title: 'Publications',
        description: 'Manage journals, conference papers, DOIs, and Centre research publications.',
        icon: '📚',
        route: '/dashboard/publications',
        status: 'Manage Publications',
        isLive: true,
        metric: s ? `${s.publicationsPublished}/${s.publicationsTotal} published` : undefined,
      },
      {
        id: 'news',
        title: 'News & Updates',
        description: 'Publish centre announcements and research news.',
        icon: '📰',
        route: '/dashboard/news',
        status: 'Manage News',
        isLive: true,
      },
      {
        id: 'events',
        title: 'Events',
        description: 'Manage conferences, workshops and centre events.',
        icon: '📅',
        route: '/dashboard/events',
        status: 'Manage Events',
        isLive: true,
      },
      {
        id: 'facilities',
        title: 'Facilities',
        description: 'Manage laboratories, equipment and centre facilities.',
        icon: '🧪',
        route: '/dashboard/facilities',
        status: 'Manage Facilities',
        isLive: true,
      },
    ];

    return cards.filter((card) => !card.superAdminOnly || isSuperAdmin);
  });

  async ngOnInit(): Promise<void> {
    try {
      const response = await this.cms.getDashboardOverview();
      this.stats.set(response.stats);
    } catch {
      this.error.set('Unable to load live dashboard metrics right now.');
    }
  }
}
