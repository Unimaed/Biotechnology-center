import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  CmsService,
  Publication,
  ResearchProject,
  StaffMember,
} from '../../../core/services/cms.service';
import { resolveMediaUrl } from '../../../core/services/media-url';

interface HeroSlide {
  src: string;
  alt: string;
  title: string;
  description: string;
}

interface GalleryItem {
  src: string;
  alt: string;
  title?: string;
  caption?: string;
}

const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    src: '/images/Slide1.jpg',
    alt: 'Biotechnology Centre',
    title: 'Biotechnology Centre',
    description: 'Advancing research, innovation and biotechnology development.',
  },
  {
    src: '/images/Slide3.jpg',
    alt: 'Biotechnology laboratory',
    title: 'Modern Laboratory Facilities',
    description: 'Supporting practical research, training and scientific discovery.',
  },
  {
    src: '/images/images.jpg',
    alt: 'Acacia senegal plant research',
    title: 'Plant Research and Development',
    description: 'Supporting sustainable agricultural research.',
  },
  {
    src: '/images/Slide55.jpg',
    alt: 'Centre facilities and equipment',
    title: 'Facilities and Equipment',
    description: 'Modern facilities supporting biotechnology research.',
  },
  {
    src: '/images/Slide11.jpg',
    alt: 'Laboratory facilities',
    title: 'Laboratory Facilities',
    description: 'Supporting scientific research and laboratory activities.',
  },
  {
    src: '/images/Slide12.jpg',
    alt: 'Laboratory equipment',
    title: 'Research Equipment',
    description: 'Equipment supporting biotechnology research.',
  },
  {
    src: '/images/Slide6.jpg',
    alt: 'Plant tissue culture laboratory',
    title: 'Plant Tissue Culture Laboratory',
    description: 'Promoting plant tissue culture research and development.',
  },
  {
    src: '/images/Slide8.jpg',
    alt: 'Acacia senegal research',
    title: 'Acacia senegal Research',
    description: 'Research on Acacia senegal micropropagation.',
  },
  {
    src: '/images/Slide9.jpg',
    alt: 'Acacia senegal plant research',
    title: 'Plant Research and Development',
    description: 'Supporting sustainable agricultural research.',
  },
];

const DEFAULT_GALLERY_IMAGES: GalleryItem[] = [
  { src: '/Gallery/Slde45.jpeg', alt: 'Bioinformatics Laboratory' },
  { src: '/Gallery/Slide46.jpeg', alt: 'Bioinformatics Laboratory equipment' },
  { src: '/Gallery/Slide47.jpeg', alt: 'Bioinformatics Laboratory workstations' },
  { src: '/Gallery/Slide48.jpeg', alt: 'Bioinformatics research facilities' },
  { src: '/Gallery/Slide49.jpeg', alt: 'Bioinformatics research facilities' },
];

@Component({
  selector: 'app-public-home',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class PublicHome implements OnInit, AfterViewInit, OnDestroy {
  private readonly cms = inject(CmsService);
  readonly year = new Date().getFullYear();

  readonly heroSlides = signal<HeroSlide[]>(DEFAULT_HERO_SLIDES);
  readonly galleryImages = signal<GalleryItem[]>(DEFAULT_GALLERY_IMAGES);
  readonly staffMembers = signal<StaffMember[]>([]);
  readonly researchProjects = signal<ResearchProject[]>([]);
  readonly publications = signal<Publication[]>([]);

  currentSlide = 0;

  private readonly slideInterval = 5000;
  private slideTimer?: ReturnType<typeof setInterval>;
  private observer?: IntersectionObserver;

  constructor(
    private elementRef: ElementRef<HTMLElement>,
    private changeDetector: ChangeDetectorRef,
    private ngZone: NgZone,
  ) {}

  mediaUrl(path: string | null | undefined): string {
    return resolveMediaUrl(path);
  }

  async ngOnInit(): Promise<void> {
    try {
      const data = await this.cms.getPublicHome();

      if (data.success) {
        const slides = data.heroSlides.map((item) => ({
          src: resolveMediaUrl(item.storage_path),
          alt: item.alt_text || item.title || item.file_name,
          title: item.title || 'Biotechnology Centre',
          description: item.caption || '',
        }));

        this.heroSlides.set(slides);
        if (this.currentSlide >= slides.length) {
          this.currentSlide = 0;
        }
        this.startSlideshow();

        const gallery = data.galleryImages.map((item) => ({
          src: resolveMediaUrl(item.storage_path),
          alt: item.alt_text || item.title || item.file_name,
          title: item.title || undefined,
          caption: item.caption || undefined,
        }));
        this.galleryImages.set(gallery);

        this.staffMembers.set(data.staff);
        this.researchProjects.set(data.researchProjects ?? []);
        this.publications.set(data.publications ?? []);
      }
    } catch {
      // Keep default static slides and gallery if backend is unreachable.
    }
  }

  ngAfterViewInit(): void {
    this.startSlideshow();
    this.initializeScrollReveal();
  }

  private startSlideshow(): void {
    this.stopSlideshow();

    const slides = this.heroSlides();
    if (slides.length <= 1) {
      return;
    }

    this.ngZone.runOutsideAngular(() => {
      this.slideTimer = setInterval(() => {
        this.ngZone.run(() => {
          const total = this.heroSlides().length;
          if (total > 0) {
            this.currentSlide = (this.currentSlide + 1) % total;
            this.changeDetector.detectChanges();
          }
        });
      }, this.slideInterval);
    });
  }

  showPreviousSlide(): void {
    const total = this.heroSlides().length;
    if (total === 0) return;

    this.currentSlide = (this.currentSlide - 1 + total) % total;
    this.changeDetector.detectChanges();
    this.restartSlideshow();
  }

  showNextSlide(): void {
    const total = this.heroSlides().length;
    if (total === 0) return;

    this.currentSlide = (this.currentSlide + 1) % total;
    this.changeDetector.detectChanges();
    this.restartSlideshow();
  }

  goToSlide(index: number): void {
    const total = this.heroSlides().length;
    if (index < 0 || index >= total) {
      return;
    }

    this.currentSlide = index;
    this.changeDetector.detectChanges();
    this.restartSlideshow();
  }

  private restartSlideshow(): void {
    this.startSlideshow();
  }

  private stopSlideshow(): void {
    if (this.slideTimer !== undefined) {
      clearInterval(this.slideTimer);
      this.slideTimer = undefined;
    }
  }

  private initializeScrollReveal(): void {
    const sections =
      this.elementRef.nativeElement.querySelectorAll('.reveal');

    if (typeof IntersectionObserver === 'undefined') {
      sections.forEach((section) => {
        section.classList.add('visible');
      });
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            this.observer?.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -50px 0px',
      },
    );

    sections.forEach((section) => {
      this.observer?.observe(section);
    });
  }

  ngOnDestroy(): void {
    this.stopSlideshow();
    this.observer?.disconnect();
  }
}
