import { Component, OnInit, inject, signal } from '@angular/core';

import { CmsService } from '../../../core/services/cms.service';
import { resolveMediaUrl } from '../../../core/services/media-url';

interface GalleryItem {
  src: string;
  alt: string;
}

const DEFAULT_GALLERY: GalleryItem[] = [
  { src: '/Gallery/Slde45.jpeg', alt: 'Bioinformatics Laboratory' },
  { src: '/Gallery/Slide46.jpeg', alt: 'Bioinformatics Laboratory equipment' },
  { src: '/Gallery/Slide47.jpeg', alt: 'Bioinformatics Laboratory workstations' },
  { src: '/Gallery/Slide48.jpeg', alt: 'Bioinformatics research facilities' },
  { src: '/Gallery/Slide49.jpeg', alt: 'Bioinformatics research facilities' },
];

@Component({
  selector: 'app-public-gallery',
  standalone: true,
  templateUrl: './gallery.html',
  styleUrl: '../public.css',
})
export class GalleryPage implements OnInit {
  private readonly cms = inject(CmsService);

  readonly galleryImages = signal<GalleryItem[]>(DEFAULT_GALLERY);

  async ngOnInit(): Promise<void> {
    try {
      const data = await this.cms.getPublicHome();
      if (data.success && data.galleryImages.length > 0) {
        this.galleryImages.set(
          data.galleryImages.map((item) => ({
            src: resolveMediaUrl(item.storage_path),
            alt: item.alt_text || item.title || item.file_name,
          })),
        );
      }
    } catch {
      // Keep default gallery if backend is unreachable.
    }
  }
}