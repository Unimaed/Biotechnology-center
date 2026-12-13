import { Component, OnInit, inject, signal } from '@angular/core';

import { CmsService, NewsArticle } from '../../../core/services/cms.service';
import { resolveMediaUrl } from '../../../core/services/media-url';

@Component({
  selector: 'app-public-news',
  standalone: true,
  templateUrl: './news.html',
  styleUrl: '../public.css',
  styles: [`
    .news-list { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 22px; }
    .news-card { background: var(--surface-background); border: 1px solid var(--border-color); border-radius: var(--radius-medium); box-shadow: var(--card-shadow); overflow: hidden; display: flex; flex-direction: column; }
    .news-card img { width: 100%; height: 190px; object-fit: cover; display: block; }
    .news-card-body { padding: 18px; display: flex; flex-direction: column; gap: 8px; }
    .news-card h3 { margin: 0; }
    .news-date { font-size: 12px; color: var(--forest-green); font-weight: 600; }
    .news-summary { margin: 0; color: var(--forest-green); line-height: 1.6; }
    @media (max-width: 900px) { .news-list { grid-template-columns: 1fr; } }
  `],
})
export class NewsPage implements OnInit {
  private readonly cms = inject(CmsService);

  readonly news = signal<NewsArticle[]>([]);
  readonly loading = signal(true);

  mediaUrl(path: string | null | undefined): string {
    return resolveMediaUrl(path);
  }

  async ngOnInit(): Promise<void> {
    try {
      this.news.set(await this.cms.getPublicNews());
    } catch {
      // Leave empty if backend is unreachable.
    } finally {
      this.loading.set(false);
    }
  }
}