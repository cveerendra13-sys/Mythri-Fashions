import { DestroyRef, Directive, ElementRef, afterNextRender, inject, input } from '@angular/core';

/**
 * Fades/slides an element in when it scrolls into view.
 * Usage: <div appReveal></div> or <div [appReveal]="120"> (delay in ms)
 */
@Directive({ selector: '[appReveal]', host: { class: 'reveal' } })
export class Reveal {
  readonly delay = input(0, { alias: 'appReveal', transform: (v: unknown) => Number(v) || 0 });

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (this.delay()) el.style.transitionDelay = `${this.delay()}ms`;
      if (!('IntersectionObserver' in window)) {
        el.classList.add('in');
        return;
      }
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            // Reveal when visible — or if the user already scrolled past it quickly.
            if (e.isIntersecting || e.boundingClientRect.top < 0) {
              el.classList.add('in');
              io.disconnect();
            }
          }
        },
        { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
      );
      io.observe(el);
      destroyRef.onDestroy(() => io.disconnect());
    });
  }
}

/** Hides a broken image so the styled placeholder behind it shows instead. */
@Directive({
  selector: 'img[appImgFallback]',
  host: { '(error)': 'onError()', '(load)': 'onLoad()', class: 'img-loading' },
})
export class ImgFallback {
  private readonly el = inject<ElementRef<HTMLImageElement>>(ElementRef).nativeElement;

  onLoad(): void {
    this.el.classList.remove('img-loading');
  }

  onError(): void {
    this.el.classList.remove('img-loading');
    this.el.classList.add('img-error');
  }
}
