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

import { CmsService } from '../../../core/services/cms.service';
import { resolveMediaUrl } from '../../../core/services/media-url';

interface HeroSlide {
  src: string;
  alt: string;
}

const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  { src: '/images/Slide1.jpg', alt: 'Biotechnology Centre' },
  { src: '/images/Slide3.jpg', alt: 'Biotechnology laboratory' },
  { src: '/images/images1.jpg', alt: 'Acacia senegal plant research' },
  { src: '/images/Slide55.jpg', alt: 'Centre facilities and equipment' },
  { src: '/images/Slide6.jpg', alt: 'Plant tissue culture laboratory' },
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

  readonly heroSlides = signal<HeroSlide[]>(DEFAULT_HERO_SLIDES);
  currentSlide = 0;

  private readonly slideInterval = 5000;
  private slideTimer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly elementRef: ElementRef<HTMLElement>,
    private readonly changeDetector: ChangeDetectorRef,
    private readonly ngZone: NgZone,
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      const data = await this.cms.getPublicHome();
      if (data.success && data.heroSlides.length > 0) {
        const slides = data.heroSlides.map((item) => ({
          src: resolveMediaUrl(item.storage_path),
          alt: item.alt_text || item.title || item.file_name,
        }));
        this.heroSlides.set(slides);
        if (this.currentSlide >= slides.length) {
          this.currentSlide = 0;
        }
      }
    } catch {
      // Keep default slides if backend is unreachable.
    }
  }

  ngAfterViewInit(): void {
    this.startSlideshow();
  }

  private startSlideshow(): void {
    this.stopSlideshow();
    if (this.heroSlides().length <= 1) return;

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

  private stopSlideshow(): void {
    if (this.slideTimer !== undefined) {
      clearInterval(this.slideTimer);
      this.slideTimer = undefined;
    }
  }

  showPreviousSlide(): void {
    const total = this.heroSlides().length;
    if (total === 0) return;
    this.currentSlide = (this.currentSlide - 1 + total) % total;
    this.changeDetector.detectChanges();
    this.startSlideshow();
  }

  showNextSlide(): void {
    const total = this.heroSlides().length;
    if (total === 0) return;
    this.currentSlide = (this.currentSlide + 1) % total;
    this.changeDetector.detectChanges();
    this.startSlideshow();
  }

  goToSlide(index: number): void {
    const total = this.heroSlides().length;
    if (index < 0 || index >= total) return;
    this.currentSlide = index;
    this.changeDetector.detectChanges();
    this.startSlideshow();
  }

  ngOnDestroy(): void {
    this.stopSlideshow();
  }
}