import { Component, OnInit, inject, signal } from '@angular/core';

import { CmsService, ResearchProject } from '../../../core/services/cms.service';
import { resolveMediaUrl } from '../../../core/services/media-url';

@Component({
  selector: 'app-public-research',
  standalone: true,
  templateUrl: './research.html',
  styleUrl: '../public.css',
})
export class ResearchPage implements OnInit {
  private readonly cms = inject(CmsService);

  readonly projects = signal<ResearchProject[]>([]);
  readonly loading = signal(true);

  mediaUrl(path: string | null | undefined): string {
    return resolveMediaUrl(path);
  }

  async ngOnInit(): Promise<void> {
    try {
      const data = await this.cms.getPublicHome();
      if (data.success) {
        this.projects.set(data.researchProjects ?? []);
      }
    } catch {
      // Leave empty if backend is unreachable.
    } finally {
      this.loading.set(false);
    }
  }
}