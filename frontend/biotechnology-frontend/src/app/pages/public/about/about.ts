import { Component, OnInit, inject, signal } from '@angular/core';

import {
  CmsService,
  StaffMember,
} from '../../../core/services/cms.service';
import { resolveMediaUrl } from '../../../core/services/media-url';

@Component({
  selector: 'app-public-about',
  standalone: true,
  templateUrl: './about.html',
  styleUrl: '../public.css',
})
export class AboutPage implements OnInit {
  private readonly cms = inject(CmsService);

  readonly staffMembers = signal<StaffMember[]>([]);

  mediaUrl(path: string | null | undefined): string {
    return resolveMediaUrl(path);
  }

  async ngOnInit(): Promise<void> {
    try {
      const data = await this.cms.getPublicHome();
      if (data.success) {
        this.staffMembers.set(data.staff ?? []);
      }
    } catch {
      // Keep empty if backend is unreachable.
    }
  }
}