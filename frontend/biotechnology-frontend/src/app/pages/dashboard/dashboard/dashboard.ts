import { Component, OnInit, computed, inject } from '@angular/core';
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';

import { AdminRole } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';

interface SidebarItem {
  label: string;
  icon: string;
  route?: string;
  exact?: boolean;
  enabled: boolean;
  roles?: AdminRole[];
}

interface SidebarSection {
  title: string;
  roles?: AdminRole[];
  items: SidebarItem[];
}

const SIDEBAR_CONFIG: SidebarSection[] = [
  {
    title: 'MAIN MENU',
    items: [
      {
        label: 'Dashboard Overview',
        icon: '▦',
        route: '/dashboard',
        exact: true,
        enabled: true,
      },
    ],
  },
  {
    title: 'CENTRE MANAGEMENT',
    items: [
      {
        label: 'Staff & Researchers',
        icon: '👥',
        route: '/dashboard/staff',
        enabled: true,
      },
      {
        label: 'UI Images & Gallery',
        icon: '🖼️',
        route: '/dashboard/media',
        enabled: true,
      },
      {
        label: 'Research Projects',
        icon: '🔬',
        route: '/dashboard/research',
        enabled: true,
      },
      {
        label: 'Publications',
        icon: '📚',
        route: '/dashboard/publications',
        enabled: true,
      },
      {
        label: 'News & Updates',
        icon: '📰',
        route: '/dashboard/news',
        enabled: true,
      },
      {
        label: 'Events',
        icon: '📅',
        route: '/dashboard/events',
        enabled: true,
      },
      {
        label: 'Facilities',
        icon: '🧪',
        route: '/dashboard/facilities',
        enabled: true,
      },
    ],
  },
  {
    title: 'ADMINISTRATION',
    roles: ['centre_director'],
    items: [
      {
        label: 'Administrator Accounts',
        icon: '⚙',
        route: '/dashboard/administrators',
        enabled: true,
        roles: ['centre_director'],
      },
      {
        label: 'Audit Logs',
        icon: '📋',
        route: '/dashboard/audit-logs',
        enabled: true,
        roles: ['centre_director'],
      },
    ],
  },
];

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly sidebarSections = computed<SidebarSection[]>(() => {
    const currentRole = this.auth.role();

    return SIDEBAR_CONFIG
      .filter((section) => !section.roles || (!!currentRole && section.roles.includes(currentRole)))
      .map((section) => ({
        ...section,
        items: section.items.filter(
          (item) => !item.roles || (!!currentRole && item.roles.includes(currentRole)),
        ),
      }))
      .filter((section) => section.items.length > 0);
  });

  async ngOnInit(): Promise<void> {
    await this.auth.refreshAdminProfile();
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login');
  }
}
