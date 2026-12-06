import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked
} from '@angular/core';

import { HttpErrorResponse } from '@angular/common/http';

import {
  DomSanitizer,
  SafeResourceUrl
} from '@angular/platform-browser';

import { ActivatedRoute, RouterLink } from '@angular/router';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { TranslatePipe } from '@ngx-translate/core';

import { resolveMediaUrls, resolveMediaUrl } from '../../../../core/http/media-url';

import { ProjectPublic } from '../../../../core/models/project.model';

import { ProjectService } from '../../../../core/services/project.service';
import { SeoService } from '../../../../core/seo/seo.service';
import { LanguageService } from '../../../../core/services/language.service';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [RouterLink, TranslatePipe],

  template: `
    <div class="app-container space-y-8 py-10 sm:py-14">
      <a
        routerLink="/projects"
        class="inline-flex items-center gap-2 text-sm font-semibold
               text-[var(--app-text-muted)] transition
               hover:text-[var(--p-primary-color)]"
      >
        <i
          class="pi pi-arrow-left text-xs rtl:rotate-180"
          aria-hidden="true"
        ></i>

        {{ 'publicPages.projects.back' | translate }}
      </a>

      @if (loading()) {
        <div class="space-y-6">
          <div
            class="h-64 animate-pulse rounded-3xl
                   bg-[var(--app-surface-muted)]"
          ></div>

          <div class="space-y-3">
            <div
              class="h-5 w-1/3 animate-pulse rounded
                     bg-[var(--app-surface-muted)]"
            ></div>

            <div
              class="h-4 w-2/3 animate-pulse rounded
                     bg-[var(--app-surface-muted)]"
            ></div>
          </div>
        </div>
      } @else if (notFound()) {
        <div
          class="rounded-2xl border border-[var(--app-border)]
                 bg-[var(--app-surface)] p-8 text-center"
        >
          <i
            class="pi pi-search text-4xl text-[var(--app-text-muted)]"
            aria-hidden="true"
          ></i>

          <h1 class="mt-4 text-2xl font-bold">
            {{ 'publicPages.projects.notFoundTitle' | translate }}
          </h1>

          <p class="mt-2 text-sm text-[var(--app-text-muted)]">
            {{ 'publicPages.projects.notFoundText' | translate }}
          </p>

          <a
            routerLink="/projects"
            class="mt-5 inline-flex min-h-10 items-center gap-2
                   rounded-xl bg-[var(--p-primary-color)] px-4 py-2
                   text-sm font-semibold
                   text-[var(--p-primary-inverse-color)]"
          >
            {{ 'publicPages.projects.back' | translate }}
          </a>
        </div>
      } @else if (error()) {
        <div
          class="rounded-2xl border border-[var(--app-border)]
                 bg-[var(--app-surface)] p-8 text-center"
        >
          <p class="font-medium text-[var(--app-text-muted)]">
            {{ 'common.loadingError' | translate }}
          </p>

          <button
            type="button"
            class="mt-5 inline-flex min-h-10 items-center gap-2
                   rounded-xl border border-[var(--app-border)] px-4
                   py-2 text-sm font-semibold"
            (click)="reload()"
          >
            <i
              class="pi pi-refresh text-xs"
              aria-hidden="true"
            ></i>

            {{ 'common.retry' | translate }}
          </button>
        </div>
      } @else {
        @if (project(); as item) {
          <article class="space-y-8">
            <!-- En-tête -->
            <header class="max-w-3xl">
              @if (item.featured) {
                <span
                  class="inline-flex items-center gap-1.5 rounded-full
                         bg-[var(--p-primary-color)] px-3 py-1
                         text-[0.65rem] font-bold uppercase tracking-wide
                         text-[var(--p-primary-inverse-color)]"
                >
                  <i
                    class="pi pi-star-fill text-[0.6rem]"
                    aria-hidden="true"
                  ></i>

                  {{ 'publicPages.projects.featured' | translate }}
                </span>
              }

              @if (item.role) {
                <p
                  class="mt-4 text-xs font-bold uppercase
                         tracking-[0.14em]
                         text-[var(--p-primary-color)]"
                >
                  {{ item.role }}
                </p>
              }

              <h1
                class="mt-2 text-3xl font-bold tracking-[-0.04em]
                       sm:text-4xl"
              >
                {{ item.title }}
              </h1>

              @if (descriptionSections().length) {
                <p class="mt-4 text-base leading-8 text-[var(--app-text-muted)]">
                  @if (colonPrefix(item.summary); as prefix) {
                    <strong class="font-semibold text-[var(--app-text)]">{{ prefix }}</strong>{{ colonBody(item.summary) }}
                  } @else {
                    {{ item.summary }}
                  }
                </p>
              } @else {
                <div class="mt-4 space-y-4 text-base leading-8 text-[var(--app-text-muted)]">
                  @for (block of paragraphBlocks(item.summary || ''); track $index) {
                    <p class="whitespace-pre-line">
                      @if (colonPrefix(block); as prefix) {
                        <strong class="font-semibold text-[var(--app-text)]">{{ prefix }}</strong>{{ colonBody(block) }}
                      } @else {
                        {{ block }}
                      }
                    </p>
                  }
                </div>
              }

              @if (item.technologies.length) {
                <div class="mt-5 flex flex-wrap gap-2">
                  @for (
                    technology of item.technologies;
                    track technology.id
                  ) {
                    <span
                      class="inline-flex items-center rounded-full
                             border border-[var(--app-border)]
                             bg-[var(--app-surface)] px-3 py-1
                             text-xs font-semibold"
                    >
                      {{ technology.name }}
                    </span>
                  }
                </div>
              }

              @if (item.demoUrl || item.repoUrl) {
                <div class="mt-6 flex flex-wrap items-center gap-3">
                  @if (item.demoUrl) {
                    <a
                      [href]="item.demoUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inline-flex min-h-11 items-center gap-2
                             rounded-xl bg-[var(--p-primary-color)] px-5
                             py-3 text-sm font-semibold
                             text-[var(--p-primary-inverse-color)]
                             transition
                             hover:bg-[var(--p-primary-hover-color)]"
                    >
                      <i
                        class="pi pi-external-link text-xs"
                        aria-hidden="true"
                      ></i>

                      {{ 'publicPages.projects.demo' | translate }}
                    </a>
                  }

                  @if (item.repoUrl) {
                    <a
                      [href]="item.repoUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inline-flex min-h-11 items-center gap-2
                             rounded-xl border border-[var(--app-border)]
                             bg-[var(--app-surface)] px-5 py-3
                             text-sm font-semibold transition
                             hover:border-[var(--p-primary-color)]
                             hover:text-[var(--p-primary-color)]"
                    >
                      <i
                        class="pi pi-github text-xs"
                        aria-hidden="true"
                      ></i>

                      {{ 'publicPages.projects.repo' | translate }}
                    </a>
                  }
                </div>
              }
            </header>

            <!-- Description détaillée -->
            @if (descriptionSections().length) {
              <section class="max-w-4xl space-y-6">
                @for (section of descriptionSections(); track $index) {
                  <div class="space-y-3">
                    @if (section.title?.trim()) {
                      <h2 class="text-xl font-bold tracking-[-0.02em]">
                        {{ section.title }}
                      </h2>
                    }

                    @if (section.type === 'paragraph') {
                      <div class="space-y-4 text-base leading-8 text-[var(--app-text-muted)]">
                        @for (block of paragraphBlocks(section.content); track $index) {
                          <p class="whitespace-pre-line">
                      @if (colonPrefix(block); as prefix) {
                        <strong class="font-semibold text-[var(--app-text)]">{{ prefix }}</strong>{{ colonBody(block) }}
                      } @else {
                        {{ block }}
                      }
                    </p>
                        }
                      </div>
                    } @else if (section.type === 'unordered_list') {
                      <ul class="list-disc space-y-2 ps-6 text-base leading-8 text-[var(--app-text-muted)]">
                        @for (entry of listItems(section.content); track $index) {
                          <li class="whitespace-pre-line">
                            @if (colonPrefix(entry); as prefix) {
                              <strong class="font-semibold text-[var(--app-text)]">{{ prefix }}</strong>{{ colonBody(entry) }}
                            } @else {
                              {{ entry }}
                            }
                          </li>
                        }
                      </ul>
                    } @else {
                      <ol class="list-decimal space-y-2 ps-6 text-base leading-8 text-[var(--app-text-muted)]">
                        @for (entry of listItems(section.content); track $index) {
                          <li class="whitespace-pre-line">
                            @if (colonPrefix(entry); as prefix) {
                              <strong class="font-semibold text-[var(--app-text)]">{{ prefix }}</strong>{{ colonBody(entry) }}
                            } @else {
                              {{ entry }}
                            }
                          </li>
                        }
                      </ol>
                    }
                  </div>
                }
              </section>
            }

﻿            <!-- Galerie -->
            <section class="space-y-4">
              <h2 class="text-lg font-semibold">
                {{ 'publicPages.projects.gallery' | translate }}
              </h2>

              @if (images().length) {
                <div class="space-y-3">
                  <div
                    class="relative h-72 overflow-hidden rounded-3xl border
                           border-[var(--app-border)]
                           bg-[var(--app-surface-muted)]
                           sm:h-[32rem]"
                  >
                    <img
                      [src]="images()[activeImage()]"
                      alt=""
                      aria-hidden="true"
                      class="absolute inset-0 h-full w-full select-none scale-110 object-cover blur-2xl opacity-60"
                      loading="lazy"
                      draggable="false"
                      (contextmenu)="$event.preventDefault()"
                      (dragstart)="$event.preventDefault()"
                      style="-webkit-touch-callout: none;"
                    />

                    <img
                      [src]="images()[activeImage()]"
                      [alt]="item.title"
                      class="relative z-[1] h-full w-full select-none object-contain"
                      loading="lazy"
                      draggable="false"
                      (contextmenu)="$event.preventDefault()"
                      (dragstart)="$event.preventDefault()"
                      style="-webkit-touch-callout: none;"
                    />

                    @if (images().length > 1) {
                      <button
                        type="button"
                        class="absolute left-3 top-1/2 z-[2] inline-flex h-10 w-10 -translate-y-1/2
                               items-center justify-center rounded-full border border-white/20
                               bg-black/35 text-white backdrop-blur-sm transition
                               hover:bg-black/55 focus:outline-none focus-visible:ring-2
                               focus-visible:ring-white/70"
                        [attr.aria-label]="'Image précédente'"
                        (click)="prevImage()"
                      >
                        <i class="pi pi-chevron-left text-sm" aria-hidden="true"></i>
                      </button>

                      <button
                        type="button"
                        class="absolute right-3 top-1/2 z-[2] inline-flex h-10 w-10 -translate-y-1/2
                               items-center justify-center rounded-full border border-white/20
                               bg-black/35 text-white backdrop-blur-sm transition
                               hover:bg-black/55 focus:outline-none focus-visible:ring-2
                               focus-visible:ring-white/70"
                        [attr.aria-label]="'Image suivante'"
                        (click)="nextImage()"
                      >
                        <i class="pi pi-chevron-right text-sm" aria-hidden="true"></i>
                      </button>

                      <div class="absolute inset-x-0 bottom-3 z-[2] flex justify-center px-3">
                        <span class="rounded-full bg-black/45 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                          {{ activeImage() + 1 }} / {{ images().length }}
                        </span>
                      </div>
                    }
                  </div>

                  @if (images().length > 1) {
                    <div class="flex gap-2 overflow-x-auto pb-1">
                      @for (image of images(); track $index) {
                        <button
                          type="button"
                          class="relative h-16 w-24 flex-none overflow-hidden rounded-xl border-2
                                 transition sm:h-20 sm:w-28"
                          [class.border-[var(--p-primary-color)]]="activeImage() === $index"
                          [class.border-transparent]="activeImage() !== $index"
                          [class.opacity-100]="activeImage() === $index"
                          [class.opacity-70]="activeImage() !== $index"
                          [attr.aria-label]="'Image ' + ( + 1)"
                          [attr.aria-current]="activeImage() === $index ? 'true' : null"
                          (click)="selectImage($index)"
                        >
                          <img
                            [src]="image"
                            alt=""
                            aria-hidden="true"
                            class="h-full w-full select-none object-cover"
                            loading="lazy"
                            draggable="false"
                            (contextmenu)="$event.preventDefault()"
                            (dragstart)="$event.preventDefault()"
                            style="-webkit-touch-callout: none;"
                          />
                        </button>
                      }
                    </div>
                  }
                </div>
              } @else {
                <div
                  class="flex h-64 items-center justify-center
                         rounded-3xl border border-[var(--app-border)]
                         bg-[var(--app-surface-muted)]
                         text-[var(--app-text-muted)]"
                >
                  {{ 'publicPages.projects.noImage' | translate }}
                </div>
              }
            </section>

            <!-- Vidéo -->
            @if (videoUrl(); as video) {
              <section class="space-y-4">
                <h2 class="text-lg font-semibold">
                  {{ 'publicPages.projects.video' | translate }}
                </h2>

                @if (youtubeId(); as ytId) {
                  <div
                    class="aspect-video w-full overflow-hidden rounded-2xl
                           border border-[var(--app-border)] bg-black"
                  >
                    <iframe
                      class="h-full w-full"
                      [src]="youtubeEmbedUrl()"
                      title="YouTube video player"
                      frameborder="0"
                      allow="accelerometer; autoplay; clipboard-write;
                             encrypted-media; gyroscope; picture-in-picture;
                             web-share"
                      referrerpolicy="strict-origin-when-cross-origin"
                      allowfullscreen
                    ></iframe>
                  </div>
                } @else if (isDirectVideo(video)) {
                  <div
                    class="aspect-video w-full overflow-hidden rounded-2xl
                           border border-[var(--app-border)] bg-black"
                  >
                    <video
                      class="h-full w-full object-contain"
                      controls
                      preload="metadata"
                      [src]="video"
                    ></video>
                  </div>
                } @else {
                  <a
                    [href]="video"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex min-h-11 items-center gap-2
                           rounded-xl border border-[var(--app-border)]
                           bg-[var(--app-surface)] px-5 py-3
                           text-sm font-semibold transition
                           hover:border-[var(--p-primary-color)]
                           hover:text-[var(--p-primary-color)]"
                  >
                    <i
                      class="pi pi-play text-xs"
                      aria-hidden="true"
                    ></i>

                    {{ 'publicPages.projects.watchVideo' | translate }}
                  </a>
                }
              </section>
            }
          </article>
        }
      }
    </div>
  `
})
export class ProjectDetailComponent {
  private readonly projectService = inject(ProjectService);
  private readonly route = inject(ActivatedRoute);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly seo = inject(SeoService);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly project = signal<ProjectPublic | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly notFound = signal(false);

  readonly activeImage = signal(0);

  private readonly slug = signal<string | null>(null);

  readonly images = computed(() =>
    resolveMediaUrls(this.project()?.images)
  );

  readonly videoUrl = computed(() =>
    resolveMediaUrl(this.project()?.video)
  );

  readonly youtubeId = computed(() =>
    this.extractYoutubeId(this.videoUrl())
  );

  readonly youtubeEmbedUrl = computed<SafeResourceUrl | null>(() => {
    const id = this.youtubeId();

    if (!id) return null;

    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube-nocookie.com/embed/${id}`
    );
  });

  readonly descriptionSections = computed(() => {
    const project = this.project();
    return (project?.descriptionSections ?? []).filter(
      section => !!section?.content?.trim()
    );
  });

  constructor() {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        this.slug.set(params.get('slug'));
      });

    effect(() => {
      this.language.current();
      const slug = this.slug();

      untracked(() => {
        if (slug) {
          this.load(slug);
        }
      });
    });
  }

  reload(): void {
    const slug = this.slug();

    if (slug) {
      this.load(slug);
    }
  }

  prevImage(): void {
    const total = this.images().length;
    if (total < 2) return;
    this.activeImage.update(i => (i - 1 + total) % total);
  }

  nextImage(): void {
    const total = this.images().length;
    if (total < 2) return;
    this.activeImage.update(i => (i + 1) % total);
  }

  selectImage(index: number): void {
    this.activeImage.set(index);
  }

  colonPrefix(text: string): string | null {
    const idx = (text ?? '').indexOf(':');
    if (idx <= 0) return null;
    return text.slice(0, idx + 1);
  }

  colonBody(text: string): string {
    const value = text ?? '';
    const idx = value.indexOf(':');
    if (idx <= 0) return value;
    return value.slice(idx + 1);
  }

  isDirectVideo(url: string): boolean {
    return /\.(mp4|webm|ogg|ogv|mov)(\?.*)?$/i.test(url);
  }

  paragraphBlocks(content: string): string[] {
    return content
      .replace(/\r\n/g, '\n')
      .split(/\n{2,}/)
      .map(block => block.trim())
      .filter(Boolean);
  }

  listItems(content: string): string[] {
    return content
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(item => item.trim())
      .filter(Boolean);
  }

  private extractYoutubeId(
    value: string | null | undefined
  ): string | null {
    if (!value) return null;

    const match = value
      .trim()
      .match(
        /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))([\w-]{11})/i
      );

    return match ? match[1] : null;
  }

  private load(slug: string): void {
    this.loading.set(true);
    this.error.set(false);
    this.notFound.set(false);
    this.activeImage.set(0);

    this.projectService.getPublicProject(slug).subscribe({
      next: project => {
        this.project.set(project);
        this.loading.set(false);
        this.seo.setProject(project);
      },

      error: (error: unknown) => {
        this.project.set(null);
        this.loading.set(false);

        if (
          error instanceof HttpErrorResponse &&
          error.status === 404
        ) {
          this.notFound.set(true);
          this.seo.setProjectNotFound();
          return;
        }

        this.error.set(true);
      }
    });
  }
}




