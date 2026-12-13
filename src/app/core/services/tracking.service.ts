import { DOCUMENT } from '@angular/common';

import {
  DestroyRef,
  Injectable,
  inject
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  NavigationEnd,
  Router
} from '@angular/router';

import { filter } from 'rxjs';

import { environment } from '../../../environments/environment';

import { LanguageService } from './language.service';

interface TrackingVisitPayload {
  visitorId: string;
  sessionId: string;
  path: string;
  title: string | null;
  referrer: string | null;
  language: string | null;
  timezone: string | null;
  screenWidth: number | null;
  screenHeight: number | null;
  doNotTrack: boolean;
}

interface PrivacyNavigator extends Navigator {
  msDoNotTrack?: string;
}

interface PrivacyWindow extends Window {
  doNotTrack?: string;
  globalPrivacyControl?: boolean;
}

const VISITOR_STORAGE_KEY = 'siw-track-visitor';
const SESSION_STORAGE_KEY = 'siw-track-session';
const ACTIVITY_STORAGE_KEY = 'siw-track-activity';

const SESSION_DEDUPE_MS = 750;
const KEY_PATTERN = /^[A-Za-z0-9._:-]{1,64}$/;

const IGNORED_PATHS = [
  '/admin',
  '/forbidden',
  '/design-system'
];

/**
 * Suivi d'audience interne, indépendant de Google Analytics.
 *
 * - L'identifiant visiteur est conservé dans `localStorage` afin de
 *   reconnaître les visiteurs récurrents.
 * - L'identifiant de session vit dans `sessionStorage` et expire après
 *   une période d'inactivité (30 minutes par défaut).
 * - Les en-têtes DNT / GPC sont respectés : aucune donnée n'est envoyée
 *   lorsque l'utilisateur demande à ne pas être suivi.
 */
@Injectable({
  providedIn: 'root'
})
export class TrackingService {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly enabled = environment.tracking.enabled;

  private readonly sessionTimeoutMs =
    environment.tracking.sessionTimeoutMinutes * 60_000;

  private readonly endpoint =
    `${environment.apiUrl}/tracking/visits`;

  private readonly fallbackVisitorId = this.generateId('v');

  private started = false;
  private lastTrackedPath: string | null = null;
  private lastTrackedAt = 0;

  /**
   * Démarre l'écoute des navigations. Idempotent : les appels
   * suivants (retour sur le site public) sont ignorés.
   */
  start(): void {
    if (!this.enabled || this.started) {
      return;
    }

    this.started = true;

    this.router.events
      .pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(event => this.track(event.urlAfterRedirects));

    // La navigation initiale peut être terminée avant la création
    // du layout public : on complète alors la page courante.
    setTimeout(() => {
      if (!this.lastTrackedPath) {
        this.track(this.router.url);
      }
    }, 0);
  }

  /**
   * Enregistre une page vue pour l'URL fournie.
   */
  track(url: string): void {
    if (!this.enabled || this.shouldRespectPrivacy()) {
      return;
    }

    const path = this.normalizePath(url);

    if (!path || this.isIgnored(path)) {
      return;
    }

    const now = Date.now();

    if (
      this.lastTrackedPath === path &&
      now - this.lastTrackedAt < SESSION_DEDUPE_MS
    ) {
      return;
    }

    const sessionId = this.resolveSessionId();

    if (!sessionId) {
      return;
    }

    const previousPath = this.lastTrackedPath;

    const payload: TrackingVisitPayload = {
      visitorId: this.resolveVisitorId(),
      sessionId,
      path,
      title: this.truncate(this.document.title, 255),
      referrer: this.truncate(
        previousPath ?? (this.document.referrer || null),
        1024
      ),
      language: this.truncate(this.language.current(), 20),
      timezone: this.truncate(this.resolveTimezone(), 80),
      screenWidth: this.screenWidth(),
      screenHeight: this.screenHeight(),
      doNotTrack: false
    };

    this.lastTrackedPath = path;
    this.lastTrackedAt = now;

    this.send(payload);
  }

  /**
   * Décore un lien de téléchargement de CV avec les identifiants
   * consommés côté serveur. Le lien reste intact si le suivi est
   * désactivé ou si l'utilisateur refuse le tracking.
   */
  decorateDownloadUrl(url: string, source = 'cv'): string {
    if (!this.enabled || this.shouldRespectPrivacy()) {
      return url;
    }

    try {
      const target = new URL(url, this.document.baseURI);
      const sessionId = this.resolveSessionId();

      target.searchParams.set('vid', this.resolveVisitorId());

      if (sessionId) {
        target.searchParams.set('sid', sessionId);
      }

      target.searchParams.set(
        'src',
        this.truncate(source, 512) ?? 'cv'
      );

      target.searchParams.set('dnt', '0');

      return target.toString();
    } catch {
      return url;
    }
  }

  /**
   * Vrai lorsque DNT ou Global Privacy Control est activé.
   */
  shouldRespectPrivacy(): boolean {
    const nav = this.window?.navigator as
      | PrivacyNavigator
      | undefined;

    const win = this.window as PrivacyWindow | undefined;

    if (!nav || !win) {
      return false;
    }

    return (
      nav.doNotTrack === '1' ||
      nav.msDoNotTrack === '1' ||
      win.doNotTrack === '1' ||
      win.globalPrivacyControl === true
    );
  }

  private get window(): Window | null {
    return typeof window === 'undefined' ? null : window;
  }

  private send(payload: TrackingVisitPayload): void {
    const win = this.window;

    if (!win || typeof win.fetch !== 'function') {
      return;
    }

    try {
      win
        .fetch(this.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          credentials: 'omit',
          keepalive: true
        })
        .catch(() => {
          // Le suivi ne doit jamais impacter le visiteur.
        });
    } catch {
      // Ignore les erreurs synchrones (mode privé, requête bloquée...).
    }
  }

  private resolveVisitorId(): string {
    const storage = this.localStorage();
    const existing = this.readStorage(
      storage,
      VISITOR_STORAGE_KEY
    );

    if (existing && KEY_PATTERN.test(existing)) {
      return existing;
    }

    const id = this.fallbackVisitorId;
    this.writeStorage(storage, VISITOR_STORAGE_KEY, id);

    return id;
  }

  private resolveSessionId(): string | null {
    const storage = this.sessionStorage();

    if (!storage) {
      return null;
    }

    const now = Date.now();
    const existing = this.readStorage(
      storage,
      SESSION_STORAGE_KEY
    );

    const lastActivity = Number(
      this.readStorage(storage, ACTIVITY_STORAGE_KEY) ?? 0
    );

    if (
      existing &&
      KEY_PATTERN.test(existing) &&
      lastActivity > 0 &&
      now - lastActivity <= this.sessionTimeoutMs
    ) {
      this.writeStorage(storage, ACTIVITY_STORAGE_KEY, String(now));

      return existing;
    }

    const id = this.generateId('s');

    this.writeStorage(storage, SESSION_STORAGE_KEY, id);
    this.writeStorage(storage, ACTIVITY_STORAGE_KEY, String(now));

    return id;
  }

  private normalizePath(url: string): string | null {
    try {
      const parsed = new URL(url, this.document.baseURI);
      const path = parsed.pathname.replace(/\/+$/, '');

      return path.length > 0 ? path : '/';
    } catch {
      return null;
    }
  }

  private isIgnored(path: string): boolean {
    return IGNORED_PATHS.some(
      ignored =>
        path === ignored || path.startsWith(`${ignored}/`)
    );
  }

  private resolveTimezone(): string | null {
    try {
      return (
        Intl.DateTimeFormat().resolvedOptions().timeZone || null
      );
    } catch {
      return null;
    }
  }

  private screenWidth(): number | null {
    const width = this.window?.screen?.width;

    return typeof width === 'number' ? width : null;
  }

  private screenHeight(): number | null {
    const height = this.window?.screen?.height;

    return typeof height === 'number' ? height : null;
  }

  private localStorage(): Storage | null {
    try {
      return this.window?.localStorage ?? null;
    } catch {
      return null;
    }
  }

  private sessionStorage(): Storage | null {
    try {
      return this.window?.sessionStorage ?? null;
    } catch {
      return null;
    }
  }

  private readStorage(
    storage: Storage | null,
    key: string
  ): string | null {
    if (!storage) {
      return null;
    }

    try {
      return storage.getItem(key);
    } catch {
      return null;
    }
  }

  private writeStorage(
    storage: Storage | null,
    key: string,
    value: string
  ): void {
    if (!storage) {
      return;
    }

    try {
      storage.setItem(key, value);
    } catch {
      // La valeur reste disponible en mémoire.
    }
  }

  private generateId(prefix: 'v' | 's'): string {
    try {
      const cryptoObject = this.window?.crypto;

      if (
        cryptoObject &&
        typeof cryptoObject.randomUUID === 'function'
      ) {
        return `${prefix}-${cryptoObject.randomUUID()}`;
      }
    } catch {
      // Fallback ci-dessous.
    }

    const random = Math.random().toString(36).slice(2, 12);
    const time = Date.now().toString(36);

    return `${prefix}-${time}-${random}`;
  }

  private truncate(
    value: string | null,
    maxLength: number
  ): string | null {
    if (!value) {
      return null;
    }

    const trimmed = value.trim();

    if (!trimmed) {
      return null;
    }

    return trimmed.length > maxLength
      ? trimmed.slice(0, maxLength)
      : trimmed;
  }
}
