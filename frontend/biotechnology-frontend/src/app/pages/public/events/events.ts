import { Component, OnInit, inject, signal } from '@angular/core';

import { CmsService, CentreEvent } from '../../../core/services/cms.service';
import { resolveMediaUrl } from '../../../core/services/media-url';

@Component({
  selector: 'app-public-events',
  standalone: true,
  templateUrl: './events.html',
  styleUrl: '../public.css',
  styles: [`
    .events-list { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 22px; }
    .event-card { background: var(--surface-background); border: 1px solid var(--border-color); border-radius: var(--radius-medium); box-shadow: var(--card-shadow); overflow: hidden; display: flex; flex-direction: column; }
    .event-card img { width: 100%; height: 190px; object-fit: cover; display: block; }
    .event-card-body { padding: 18px; display: flex; flex-direction: column; gap: 8px; }
    .event-card h3 { margin: 0; }
    .event-tags { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .event-type { padding: 3px 9px; border-radius: 6px; background: var(--primary-blue-light); color: var(--primary-blue-dark); font-size: 11px; font-weight: 700; }
    .event-when { font-size: 12px; color: var(--forest-green); font-weight: 600; }
    .event-desc { margin: 0; color: var(--forest-green); line-height: 1.6; }
    @media (max-width: 900px) { .events-list { grid-template-columns: 1fr; } }
  `],
})
export class EventsPage implements OnInit {
  private readonly cms = inject(CmsService);

  readonly events = signal<CentreEvent[]>([]);
  readonly loading = signal(true);

  mediaUrl(path: string | null | undefined): string {
    return resolveMediaUrl(path);
  }

  async ngOnInit(): Promise<void> {
    try {
      this.events.set(await this.cms.getPublicEvents());
    } catch {
      // Leave empty if backend is unreachable.
    } finally {
      this.loading.set(false);
    }
  }
}