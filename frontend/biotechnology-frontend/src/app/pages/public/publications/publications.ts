import { Component, OnInit, inject, signal } from '@angular/core';

import { CmsService, Publication } from '../../../core/services/cms.service';

@Component({
  selector: 'app-public-publications',
  standalone: true,
  templateUrl: './publications.html',
  styleUrl: '../public.css',
})
export class PublicationsPage implements OnInit {
  private readonly cms = inject(CmsService);

  readonly publications = signal<Publication[]>([]);
  readonly loading = signal(true);

  async ngOnInit(): Promise<void> {
    try {
      const data = await this.cms.getPublicHome();
      if (data.success) {
        this.publications.set(data.publications ?? []);
      }
    } catch {
      // Leave empty if backend is unreachable.
    } finally {
      this.loading.set(false);
    }
  }
}