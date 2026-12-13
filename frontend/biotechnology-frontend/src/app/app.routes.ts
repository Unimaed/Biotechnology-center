import { Routes } from '@angular/router';

import {
  authGuard,
  guestGuard,
  roleGuard,
} from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/public/public-shell').then((m) => m.PublicShell),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/public/home/home').then((m) => m.PublicHome),
      },

      {
        path: 'facilities',
        loadComponent: () =>
          import('./pages/public/facilities/facilities').then((m) => m.FacilitiesPage),
      },
      {
        path: 'about',
        loadComponent: () =>
          import('./pages/public/about/about').then((m) => m.AboutPage),
      },
      {
        path: 'contact',
        loadComponent: () =>
          import('./pages/public/contact/contact').then(
            (m) => m.ContactPage,
          ),
      },
      {
        path: 'training',
        loadComponent: () =>
          import('./pages/public/training/training').then(
            (m) => m.TrainingPage,
          ),
      },
      {
        path: 'gallery',
        loadComponent: () =>
          import('./pages/public/gallery/gallery').then((m) => m.GalleryPage),
      },
      {
        path: 'research',
        loadComponent: () =>
          import('./pages/public/research/research').then((m) => m.ResearchPage),
      },
      {
        path: 'publications',
        loadComponent: () =>
          import('./pages/public/publications/publications').then(
            (m) => m.PublicationsPage,
          ),
      },
      {
        path: 'news',
        loadComponent: () =>
          import('./pages/public/news/news').then((m) => m.NewsPage),
      },
      {
        path: 'events',
        loadComponent: () =>
          import('./pages/public/events/events').then((m) => m.EventsPage),
      },
      {
        path: 'contact',
        loadComponent: () =>
          import('./pages/public/contact/contact').then((m) => m.ContactPage),
      },
    ],
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: 'change-password',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/change-password/change-password/change-password').then(
        (m) => m.ChangePassword,
      ),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/dashboard/dashboard/dashboard').then((m) => m.Dashboard),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/dashboard/views/dashboard-overview').then(
            (m) => m.DashboardOverview,
          ),
      },
      {
        path: 'staff',
        loadComponent: () =>
          import('./pages/dashboard/views/staff-manager').then(
            (m) => m.StaffManager,
          ),
      },
      {
        path: 'media',
        loadComponent: () =>
          import('./pages/dashboard/views/media-manager').then(
            (m) => m.MediaManager,
          ),
      },
      {
        path: 'research',
        loadComponent: () =>
          import('./pages/dashboard/views/research-manager').then(
            (m) => m.ResearchManager,
          ),
      },
      {
        path: 'publications',
        loadComponent: () =>
          import('./pages/dashboard/views/publications-manager').then(
            (m) => m.PublicationsManager,
          ),
      },
      {
        path: 'news',
        loadComponent: () =>
          import('./pages/dashboard/views/news-manager').then(
            (m) => m.NewsManager,
          ),
      },
      {
        path: 'events',
        loadComponent: () =>
          import('./pages/dashboard/views/events-manager').then(
            (m) => m.EventsManager,
          ),
      },
      {
        path: 'facilities',
        loadComponent: () =>
          import('./pages/dashboard/views/facilities-manager').then(
            (m) => m.FacilitiesManager,
          ),
      },
      {
        path: 'administrators',
        canActivate: [roleGuard],
        data: { roles: ['centre_director'] },
        loadComponent: () =>
          import('./pages/dashboard/views/admin-users-manager').then(
            (m) => m.AdminUsersManager,
          ),
      },
      {
        path: 'audit-logs',
        canActivate: [roleGuard],
        data: { roles: ['centre_director'] },
        loadComponent: () =>
          import('./pages/dashboard/views/audit-logs-viewer').then(
            (m) => m.AuditLogsViewer,
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
