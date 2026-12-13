import { Component, OnInit, inject, signal } from '@angular/core';

import { CmsService, Facility } from '../../../core/services/cms.service';
import { resolveMediaUrl } from '../../../core/services/media-url';

@Component({
  selector: 'app-public-facilities',
  standalone: true,
  templateUrl: './facilities.html',
  styleUrl: '../public.css',
})
export class FacilitiesPage implements OnInit {
  private readonly cms = inject(CmsService);

  readonly facilities = signal<Facility[]>([]);
  readonly loading = signal(true);

  mediaUrl(path: string | null | undefined): string {
    return resolveMediaUrl(path);
  }

  async ngOnInit(): Promise<void> {
    try {
      this.facilities.set(await this.cms.getPublicFacilities());
    } catch {
      // Leave empty if backend is unreachable.
    } finally {
      this.loading.set(false);
    }
  }
}