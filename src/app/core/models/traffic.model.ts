/**
 * Modèles de l'API d'administration du trafic
 * (`/api/v1/admin/traffic`).
 */

export type DeviceType =
  | 'DESKTOP'
  | 'MOBILE'
  | 'TABLET'
  | 'BOT'
  | 'OTHER'
  | 'UNKNOWN';

export type TrafficTab = 'visitors' | 'visits' | 'downloads';

export interface ClientInfo {
  ipAddress: string | null;
  country: string | null;
  countryCode: string | null;
  region: string | null;
  city: string | null;
  deviceType: DeviceType | null;
  deviceBrand: string | null;
  deviceModel: string | null;
  os: string | null;
  osVersion: string | null;
  browser: string | null;
  browserVersion: string | null;
  userAgent: string | null;
  language: string | null;
  timezone: string | null;
  screenWidth: number | null;
  screenHeight: number | null;
}

export interface VisitorSummary {
  id: string;
  firstSeenAt: string;
  lastSeenAt: string;
  sessionCount: number;
  pageViewCount: number;
  downloadCount: number;
  returning: boolean;
  country: string | null;
  countryCode: string | null;
  region: string | null;
  city: string | null;
  deviceType: DeviceType | null;
  deviceBrand: string | null;
  deviceModel: string | null;
  os: string | null;
  osVersion: string | null;
  browser: string | null;
  browserVersion: string | null;
  ipAddress: string | null;
  language: string | null;
  timezone: string | null;
  screenWidth: number | null;
  screenHeight: number | null;
}

export interface VisitorSession {
  id: string;
  startedAt: string;
  lastSeenAt: string;
  durationSeconds: number;
  entryPath: string | null;
  exitPath: string | null;
  pageViewCount: number;
  referrer: string | null;
  firstVisit: boolean;
  clientInfo: ClientInfo | null;
}

export interface VisitEvent {
  id: string;
  sessionId: string | null;
  path: string;
  title: string | null;
  referrer: string | null;
  occurredAt: string;
}

export interface CvDownload {
  id: string;
  visitorId: string | null;
  locale: string | null;
  sourcePath: string | null;
  occurredAt: string;
  clientInfo: ClientInfo | null;
}

export interface VisitorDetail {
  visitor: VisitorSummary;
  sessions: VisitorSession[];
  events: VisitEvent[];
  downloads: CvDownload[];
}

export interface TrafficTotals {
  visitors: number;
  newVisitors: number;
  returningVisitors: number;
  visits: number;
  pageViews: number;
  downloads: number;
  uniqueDownloaders: number;
  averageVisitsPerVisitor: number;
}

export interface TrafficDailyPoint {
  date: string;
  visitors: number;
  visits: number;
  pageViews: number;
  downloads: number;
}

export interface TrafficBreakdownPoint {
  key: string;
  label: string;
  value: number;
}

export interface TrafficStats {
  from: string;
  to: string;
  allTime: TrafficTotals;
  period: TrafficTotals;
  daily: TrafficDailyPoint[];
  countries: TrafficBreakdownPoint[];
  devices: TrafficBreakdownPoint[];
  browsers: TrafficBreakdownPoint[];
  operatingSystems: TrafficBreakdownPoint[];
  pages: TrafficBreakdownPoint[];
  referrers: TrafficBreakdownPoint[];
}

export interface TrafficFilterOptions {
  countries: TrafficBreakdownPoint[];
  browsers: string[];
  operatingSystems: string[];
  devices: string[];
  locales: string[];
}

/**
 * Paramètres communs aux tableaux. Les valeurs vides sont ignorées
 * par `buildHttpParams`.
 */
export interface TrafficTableQuery {
  page?: number;
  size?: number;
  search?: string;
  country?: string;
  device?: DeviceType;
  browser?: string;
  os?: string;
  returning?: boolean;
  locale?: string;
  from?: string;
  to?: string;
}
