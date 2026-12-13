import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-public-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './public-shell.html',
  styleUrl: './public.css',
})
export class PublicShell implements OnInit, AfterViewInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly changeDetector = inject(ChangeDetectorRef);

  readonly year = new Date().getFullYear();

  private observer?: IntersectionObserver;
  private navSubscription?: { unsubscribe: () => void };

  ngOnInit(): void {
    this.navSubscription = this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        window.scrollTo({ top: 0, behavior: 'auto' });
        this.changeDetector.detectChanges();
        this.initializeScrollReveal();
      });
  }

  ngAfterViewInit(): void {
    this.initializeScrollReveal();
  }

  private initializeScrollReveal(): void {
    const sections =
      this.elementRef.nativeElement.querySelectorAll('.reveal');

    if (typeof IntersectionObserver === 'undefined') {
      sections.forEach((section: Element) => section.classList.add('visible'));
      return;
    }

    this.observer?.disconnect();
    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            this.observer?.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -50px 0px' },
    );

    sections.forEach((section: Element) => {
      if (!section.classList.contains('visible')) {
        this.observer?.observe(section);
      }
    });
  }

  ngOnDestroy(): void {
    this.navSubscription?.unsubscribe();
    this.observer?.disconnect();
  }
}