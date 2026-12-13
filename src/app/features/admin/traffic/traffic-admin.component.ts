import { NgTemplateOutlet } from '@angular/common';

import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';

import {
  AbstractControl,
  FormControl,
  ReactiveFormsModule
} from '@angular/forms';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import {
  TranslatePipe,
  TranslateService
} from '@ngx-translate/core';

import {
  ConfirmationService,
  MessageService
} from 'primeng/api';

import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DatePickerModule } from 'primeng/datepicker';
import { DrawerModule } from 'primeng/drawer';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import {
  PaginatorModule,
  PaginatorState
} from 'primeng/paginator';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';

import {
  HttpErrorResponse
} from '@angular/common/http';

import {
  debounceTime,
  distinctUntilChanged,
  finalize
} from 'rxjs';

import type {
  ChartConfiguration,
  ChartOptions
} from 'chart.js';

import {
  ClientInfo,
  CvDownload,
  DeviceType,
  TrafficBreakdownPoint,
  TrafficFilterOptions,
  TrafficStats,
  TrafficTab,
  TrafficTableQuery,
  VisitorDetail,
  VisitorSession,
  VisitorSummary
} from '../../../core/models/traffic.model';

import {
  LanguageService
} from '../../../core/services/language.service';

import {
  ThemeService
} from '../../../core/services/theme.service';

import {
  TrafficService
} from '../../../core/services/traffic.service';

import {
  ChartCanvasComponent
} from '../dashboard/chart-canvas.component';

type TagSeverity =
  | 'success'
  | 'info'
  | 'warn'
  | 'danger'
  | 'secondary'
  | 'contrast';

interface KpiCard {
  labelKey: string;
  hintKey: string;
  value: string;
  icon: string;
  iconClass: string;
}

interface ChartTheme {
  text: string;
  muted: string;
  grid: string;
  border: string;
  surface: string;
}

interface TabDefinition {
  key: TrafficTab;
  labelKey: string;
  icon: string;
}

const CHART_COLORS = [
  '#6366f1',
  '#22c55e',
  '#f59e0b',
  '#ef4444',
  '#0ea5e9',
  '#a855f7',
  '#14b8a6',
  '#f97316'
];

const KPI_TONES = [
  'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300',
  'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300',
  'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300',
  'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300',
  'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300',
  'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300',
  'bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-300',
  'bg-slate-100 text-slate-600 dark:bg-slate-500/10 dark:text-slate-300'
];

@Component({
  selector: 'app-admin-traffic',
  standalone: true,

  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    TranslatePipe,
    ButtonModule,
    CardModule,
    ConfirmDialogModule,
    DatePickerModule,
    DrawerModule,
    IconFieldModule,
    InputIconModule,
    InputTextModule,
    MessageModule,
    PaginatorModule,
    SelectModule,
    TableModule,
    TagModule,
    TooltipModule,
    ChartCanvasComponent
  ],

  providers: [ConfirmationService],

  template: `
    <div class="space-y-6">
      <!-- En-tête -->
      <section
        class="flex flex-wrap items-start justify-between gap-4"
      >
        <div>
          <p
            class="text-xs font-bold uppercase tracking-[0.14em]
                   text-[var(--p-primary-color)]"
          >
            {{ 'adminNav.traffic' | translate }}
          </p>

          <h1
            class="mt-2 text-2xl font-bold tracking-[-0.035em]
                   sm:text-3xl"
          >
            {{ 'adminPages.traffic.title' | translate }}
          </h1>

          <p class="mt-2 max-w-2xl app-muted">
            {{ 'adminPages.traffic.subtitle' | translate }}
          </p>

          @if (lastUpdatedLabel()) {
            <p class="mt-2 text-xs app-muted">
              {{ 'adminTraffic.updatedAt' | translate }}
              {{ lastUpdatedLabel() }}
            </p>
          }
        </div>

        <p-button
          icon="pi pi-refresh"
          [label]="'adminTraffic.refresh' | translate"
          severity="secondary"
          [outlined]="true"
          [loading]="statsLoading()"
          (onClick)="refreshAll()"
        />
      </section>

      @if (statsError(); as error) {
        <p-message severity="error" styleClass="w-full">
          {{ error }}
        </p-message>
      }

      @if (stats(); as s) {
        <!-- Indicateurs clés -->
        <div
          class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          @for (kpi of kpis(); track kpi.labelKey) {
            <article
              class="rounded-2xl border border-[var(--app-border)]
                     bg-[var(--app-surface)] p-5
                     shadow-[0_10px_30px_-24px_rgba(15,23,42,0.4)]"
            >
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p
                    class="text-xs font-semibold uppercase
                           tracking-wide app-muted"
                  >
                    {{ kpi.labelKey | translate }}
                  </p>

                  <p
                    class="mt-2 text-3xl font-bold
                           tracking-[-0.04em]"
                  >
                    {{ kpi.value }}
                  </p>
                </div>

                <span
                  [class]="
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ' +
                    kpi.iconClass
                  "
                >
                  <i
                    [class]="kpi.icon + ' text-lg'"
                    aria-hidden="true"
                  ></i>
                </span>
              </div>

              <p class="mt-3 text-xs leading-5 app-muted">
                {{ kpi.hintKey | translate }}
              </p>
            </article>
          }
        </div>

        <p class="text-center text-xs app-muted">
          {{
            'adminTraffic.allTimeStrip'
              | translate : {
                  visitors: formatNumber(s.allTime.visitors),
                  visits: formatNumber(s.allTime.visits),
                  pageViews: formatNumber(s.allTime.pageViews),
                  downloads: formatNumber(s.allTime.downloads)
                }
          }}
        </p>

        <!-- Tendance -->
        <section class="app-panel flex flex-col gap-4">
          <header
            class="flex flex-wrap items-start justify-between gap-3"
          >
            <div>
              <h2 class="text-base font-semibold">
                {{ 'adminTraffic.charts.trendTitle' | translate }}
              </h2>

              <p class="mt-1 text-xs app-muted">
                {{
                  'adminTraffic.charts.trendSubtitle' | translate
                }}
              </p>
            </div>

            <span class="chart-total-badge">
              {{ formatNumber(s.period.pageViews) }}
            </span>
          </header>

          @if (hasPoints(s.daily)) {
            <div class="h-80">
              <app-chart-canvas
                [config]="trendChart()"
                [ariaLabel]="
                  'adminTraffic.charts.trendTitle' | translate
                "
              />
            </div>
          } @else {
            <ng-container [ngTemplateOutlet]="emptyBlock" />
          }
        </section>

        <!-- Répartitions -->
        <div class="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
          <!-- Pays -->
          <section class="app-panel flex flex-col gap-4">
            <header
              class="flex items-start justify-between gap-3"
            >
              <div>
                <h2 class="text-base font-semibold">
                  {{
                    'adminTraffic.charts.countriesTitle' | translate
                  }}
                </h2>

                <p class="mt-1 text-xs app-muted">
                  {{
                    'adminTraffic.charts.countriesSubtitle'
                      | translate
                  }}
                </p>
              </div>

              <span class="chart-total-badge">
                {{ formatNumber(totalOf(s.countries)) }}
              </span>
            </header>

            @if (hasPoints(s.countries)) {
              <div class="h-72">
                <app-chart-canvas
                  [config]="countryChart()"
                  [ariaLabel]="
                    'adminTraffic.charts.countriesTitle'
                      | translate
                  "
                />
              </div>
            } @else {
              <ng-container [ngTemplateOutlet]="emptyBlock" />
            }
          </section>

          <!-- Appareils -->
          <section class="app-panel flex flex-col gap-4">
            <header
              class="flex items-start justify-between gap-3"
            >
              <div>
                <h2 class="text-base font-semibold">
                  {{
                    'adminTraffic.charts.devicesTitle' | translate
                  }}
                </h2>

                <p class="mt-1 text-xs app-muted">
                  {{
                    'adminTraffic.charts.devicesSubtitle'
                      | translate
                  }}
                </p>
              </div>

              <span class="chart-total-badge">
                {{ formatNumber(totalOf(s.devices)) }}
              </span>
            </header>

            @if (hasPoints(s.devices)) {
              <div class="h-72">
                <app-chart-canvas
                  [config]="deviceChart()"
                  [ariaLabel]="
                    'adminTraffic.charts.devicesTitle' | translate
                  "
                />
              </div>
            } @else {
              <ng-container [ngTemplateOutlet]="emptyBlock" />
            }
          </section>

          <!-- Navigateurs -->
          <section class="app-panel flex flex-col gap-4">
            <header
              class="flex items-start justify-between gap-3"
            >
              <div>
                <h2 class="text-base font-semibold">
                  {{
                    'adminTraffic.charts.browsersTitle' | translate
                  }}
                </h2>

                <p class="mt-1 text-xs app-muted">
                  {{
                    'adminTraffic.charts.browsersSubtitle'
                      | translate
                  }}
                </p>
              </div>

              <span class="chart-total-badge">
                {{ formatNumber(totalOf(s.browsers)) }}
              </span>
            </header>

            @if (hasPoints(s.browsers)) {
              <div class="h-72">
                <app-chart-canvas
                  [config]="browserChart()"
                  [ariaLabel]="
                    'adminTraffic.charts.browsersTitle'
                      | translate
                  "
                />
              </div>
            } @else {
              <ng-container [ngTemplateOutlet]="emptyBlock" />
            }
          </section>

          <!-- Systèmes -->
          <section class="app-panel flex flex-col gap-4">
            <header
              class="flex items-start justify-between gap-3"
            >
              <div>
                <h2 class="text-base font-semibold">
                  {{
                    'adminTraffic.charts.systemsTitle' | translate
                  }}
                </h2>

                <p class="mt-1 text-xs app-muted">
                  {{
                    'adminTraffic.charts.systemsSubtitle'
                      | translate
                  }}
                </p>
              </div>

              <span class="chart-total-badge">
                {{ formatNumber(totalOf(s.operatingSystems)) }}
              </span>
            </header>

            @if (hasPoints(s.operatingSystems)) {
              <div class="h-72">
                <app-chart-canvas
                  [config]="systemChart()"
                  [ariaLabel]="
                    'adminTraffic.charts.systemsTitle' | translate
                  "
                />
              </div>
            } @else {
              <ng-container [ngTemplateOutlet]="emptyBlock" />
            }
          </section>

          <!-- Pages -->
          <section class="app-panel flex flex-col gap-4">
            <header
              class="flex items-start justify-between gap-3"
            >
              <div>
                <h2 class="text-base font-semibold">
                  {{
                    'adminTraffic.charts.pagesTitle' | translate
                  }}
                </h2>

                <p class="mt-1 text-xs app-muted">
                  {{
                    'adminTraffic.charts.pagesSubtitle' | translate
                  }}
                </p>
              </div>

              <span class="chart-total-badge">
                {{ formatNumber(totalOf(s.pages)) }}
              </span>
            </header>

            @if (hasPoints(s.pages)) {
              <div class="h-72">
                <app-chart-canvas
                  [config]="pageChart()"
                  [ariaLabel]="
                    'adminTraffic.charts.pagesTitle' | translate
                  "
                />
              </div>
            } @else {
              <ng-container [ngTemplateOutlet]="emptyBlock" />
            }
          </section>

          <!-- Sources -->
          <section class="app-panel flex flex-col gap-4">
            <header
              class="flex items-start justify-between gap-3"
            >
              <div>
                <h2 class="text-base font-semibold">
                  {{
                    'adminTraffic.charts.referrersTitle'
                      | translate
                  }}
                </h2>

                <p class="mt-1 text-xs app-muted">
                  {{
                    'adminTraffic.charts.referrersSubtitle'
                      | translate
                  }}
                </p>
              </div>

              <span class="chart-total-badge">
                {{ formatNumber(totalOf(s.referrers)) }}
              </span>
            </header>

            @if (hasPoints(s.referrers)) {
              <div class="h-72">
                <app-chart-canvas
                  [config]="referrerChart()"
                  [ariaLabel]="
                    'adminTraffic.charts.referrersTitle'
                      | translate
                  "
                />
              </div>
            } @else {
              <ng-container [ngTemplateOutlet]="emptyBlock" />
            }
          </section>
        </div>
      } @else if (statsLoading()) {
        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          @for (item of [1, 2, 3, 4]; track item) {
            <div
              class="h-32 animate-pulse rounded-2xl
                     bg-[var(--app-surface-muted)]"
            ></div>
          }
        </div>

        <div class="h-96 animate-pulse rounded-2xl
                    bg-[var(--app-surface-muted)]"></div>
      }

      <!-- Barre de filtres -->
      <section class="app-panel space-y-4">
        <div class="flex flex-wrap items-end gap-3">
          <label
            class="flex w-full flex-col gap-1 text-xs
                   font-semibold app-muted sm:w-auto"
          >
            {{ 'adminTraffic.dateRange' | translate }}

            <p-datepicker
              [formControl]="dateRangeControl"
              selectionMode="range"
              [readonlyInput]="true"
              [showButtonBar]="true"
              [maxDate]="today"
              dateFormat="dd/mm/yy"
              styleClass="w-full sm:w-72"
              [ariaLabel]="'adminTraffic.dateRange' | translate"
            />
          </label>

          <p-button
            [label]="'adminTraffic.apply' | translate"
            icon="pi pi-filter"
            [loading]="statsLoading()"
            (onClick)="applyDateRange()"
          />

          <p-button
            [label]="'adminTraffic.reset' | translate"
            icon="pi pi-filter-slash"
            severity="secondary"
            [outlined]="true"
            (onClick)="resetFilters()"
          />

          <p-iconfield class="ms-auto w-full sm:w-auto">
            <p-inputicon styleClass="pi pi-search" />

            <input
              pInputText
              type="search"
              class="w-full sm:w-80"
              [formControl]="searchControl"
              [placeholder]="'adminTraffic.search' | translate"
              [attr.aria-label]="'adminTraffic.search' | translate"
            />
          </p-iconfield>
        </div>

        <!-- Onglets -->
        <div
          class="flex flex-wrap gap-2 border-b
                 border-[var(--app-border)] pb-2"
        >
          @for (tab of tabs; track tab.key) {
            <button
              type="button"
              [class]="
                'flex items-center gap-2 rounded-full px-3.5 py-2 ' +
                'text-sm font-semibold transition ' +
                (activeTab() === tab.key
                  ? 'bg-[var(--p-primary-color)] text-[var(--p-primary-inverse-color)] shadow-sm'
                  : 'text-[var(--app-text-muted)] hover:bg-[var(--app-surface-muted)]')
              "
              [attr.aria-pressed]="activeTab() === tab.key"
              (click)="selectTab(tab.key)"
            >
              <i [class]="tab.icon" aria-hidden="true"></i>

              {{ tab.labelKey | translate }}

              <span
                class="rounded-full bg-black/10 px-1.5 py-0.5
                       text-[11px] font-bold"
              >
                {{ tabTotal(tab.key) }}
              </span>
            </button>
          }
        </div>

        <!-- Filtres du tableau -->
        <div class="flex flex-wrap items-center gap-2">
          <p-select
            [options]="countryOptions()"
            optionLabel="label"
            optionValue="value"
            [formControl]="countryControl"
            [ariaLabel]="'adminTraffic.allCountries' | translate"
            styleClass="w-48"
          />

          <p-select
            [options]="deviceOptions()"
            optionLabel="label"
            optionValue="value"
            [formControl]="deviceControl"
            [ariaLabel]="'adminTraffic.allDevices' | translate"
            styleClass="w-44"
          />

          @if (activeTab() !== 'downloads') {
            <p-select
              [options]="browserOptions()"
              optionLabel="label"
              optionValue="value"
              [formControl]="browserControl"
              [ariaLabel]="'adminTraffic.allBrowsers' | translate"
              styleClass="w-44"
            />

            <p-select
              [options]="systemOptions()"
              optionLabel="label"
              optionValue="value"
              [formControl]="osControl"
              [ariaLabel]="'adminTraffic.allSystems' | translate"
              styleClass="w-44"
            />
          }

          @if (activeTab() === 'visitors') {
            <p-select
              [options]="returningOptions()"
              optionLabel="label"
              optionValue="value"
              [formControl]="returningControl"
              [ariaLabel]="'adminTraffic.allVisitors' | translate"
              styleClass="w-44"
            />
          }

          @if (activeTab() === 'downloads') {
            <p-select
              [options]="localeOptions()"
              optionLabel="label"
              optionValue="value"
              [formControl]="localeControl"
              [ariaLabel]="'adminTraffic.allLocales' | translate"
              styleClass="w-40"
            />
          }
        </div>
      </section>

      @if (tableError(); as error) {
        <p-message severity="error" styleClass="w-full">
          {{ error }}
        </p-message>
      }

      <!-- Tableaux -->
      @switch (activeTab()) {
        @case ('visitors') {
          <p-card styleClass="overflow-hidden rounded-2xl">
            <p-table
              [value]="visitors()"
              [loading]="tableLoading()"
              dataKey="id"
              size="small"
              [rowHover]="true"
              [tableStyle]="{ 'min-width': '66rem' }"
            >
              <ng-template #header>
                <tr>
                  <th class="w-44">
                    {{ 'adminTraffic.visitors.visitor' | translate }}
                  </th>

                  <th class="w-48">
                    {{ 'adminTraffic.visitors.location' | translate }}
                  </th>

                  <th class="w-48">
                    {{ 'adminTraffic.visitors.device' | translate }}
                  </th>

                  <th class="w-40">
                    {{ 'adminTraffic.visitors.browser' | translate }}
                  </th>

                  <th class="w-36">
                    {{ 'adminTraffic.visitors.ip' | translate }}
                  </th>

                  <th>
                    {{ 'adminTraffic.visitors.activity' | translate }}
                  </th>

                  <th class="w-44">
                    {{ 'adminTraffic.visitors.lastSeen' | translate }}
                  </th>

                  <th class="w-28">
                    {{ 'adminTraffic.visitors.actions' | translate }}
                  </th>
                </tr>
              </ng-template>

              <ng-template #body let-visitor>
                <tr>
                  <td>
                    <div class="flex items-center gap-2">
                      <code
                        class="rounded bg-[var(--app-surface-muted)]
                               px-1.5 py-0.5 text-xs"
                      >
                        {{ shortId(visitor.id) }}
                      </code>

                      <p-tag
                        [severity]="
                          visitor.returning ? 'info' : 'success'
                        "
                        [value]="
                          (visitor.returning
                            ? 'adminTraffic.visitors.returning'
                            : 'adminTraffic.visitors.new'
                          ) | translate
                        "
                        [rounded]="true"
                      />
                    </div>
                  </td>

                  <td>
                    <div class="font-medium">
                      {{
                        countryLine(
                          visitor.country,
                          visitor.countryCode
                        )
                      }}
                    </div>

                    <p class="text-xs app-muted">
                      {{ placeLine(visitor.city, visitor.region) }}
                    </p>
                  </td>

                  <td>
                    <div class="flex items-center gap-2">
                      <i
                        [class]="deviceIcon(visitor.deviceType)"
                        aria-hidden="true"
                      ></i>

                      <div>
                        <div class="font-medium">
                          {{
                            deviceName(
                              visitor.deviceBrand,
                              visitor.deviceModel,
                              visitor.deviceType
                            )
                          }}
                        </div>

                        <p class="text-xs app-muted">
                          {{ osLabel(visitor.os, visitor.osVersion) }}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td>
                    <div class="font-medium">
                      {{
                        browserLabel(
                          visitor.browser,
                          visitor.browserVersion
                        )
                      }}
                    </div>
                  </td>

                  <td>
                    <code class="text-xs">
                      {{ visitor.ipAddress || '—' }}
                    </code>
                  </td>

                  <td>
                    <p class="text-xs app-muted">
                      {{ visitorActivity(visitor) }}
                    </p>
                  </td>

                  <td>
                    <div class="text-sm">
                      {{ formatDateTime(visitor.lastSeenAt) }}
                    </div>

                    <p class="text-xs app-muted">
                      {{ formatDateTime(visitor.firstSeenAt) }}
                    </p>
                  </td>

                  <td>
                    <div class="flex items-center gap-1">
                      <p-button
                        icon="pi pi-eye"
                        severity="secondary"
                        [text]="true"
                        [rounded]="true"
                        [ariaLabel]="
                          'adminTraffic.visitors.view' | translate
                        "
                        [pTooltip]="
                          'adminTraffic.visitors.view' | translate
                        "
                        (onClick)="openVisitor(visitor.id)"
                      />

                      <p-button
                        icon="pi pi-trash"
                        severity="danger"
                        [text]="true"
                        [rounded]="true"
                        [loading]="deletingId() === visitor.id"
                        [ariaLabel]="
                          'adminTraffic.visitors.delete' | translate
                        "
                        [pTooltip]="
                          'adminTraffic.visitors.delete' | translate
                        "
                        (onClick)="confirmDeleteVisitor(visitor)"
                      />
                    </div>
                  </td>
                </tr>
              </ng-template>

              <ng-template #emptymessage>
                <tr>
                  <td colspan="8">
                    <div
                      class="flex flex-col items-center gap-3
                             py-14 text-center"
                    >
                      <span
                        class="flex h-14 w-14 items-center
                               justify-center rounded-full
                               bg-[var(--app-surface-muted)]"
                      >
                        <i
                          class="pi pi-users text-2xl app-muted"
                        ></i>
                      </span>

                      <p class="font-semibold">
                        {{
                          'adminTraffic.visitors.empty' | translate
                        }}
                      </p>

                      <p class="max-w-xs text-sm app-muted">
                        @if (hasFilters()) {
                          {{
                            'adminTraffic.visitors.searchEmpty'
                              | translate
                          }}
                        } @else {
                          {{
                            'adminTraffic.visitors.emptyHint'
                              | translate
                          }}
                        }
                      </p>
                    </div>
                  </td>
                </tr>
              </ng-template>
            </p-table>

            @if (visitorsTotal() > pageSize) {
              <p-paginator
                [rows]="pageSize"
                [totalRecords]="visitorsTotal()"
                [first]="visitorsPage() * pageSize"
                (onPageChange)="onVisitorsPageChange($event)"
                styleClass="rounded-none border-t
                            border-[var(--app-border)]"
              />
            }
          </p-card>
        }

        @case ('visits') {
          <p-card styleClass="overflow-hidden rounded-2xl">
            <p-table
              [value]="visits()"
              [loading]="tableLoading()"
              dataKey="id"
              size="small"
              [rowHover]="true"
              [tableStyle]="{ 'min-width': '62rem' }"
            >
              <ng-template #header>
                <tr>
                  <th class="w-44">
                    {{ 'adminTraffic.visits.startedAt' | translate }}
                  </th>

                  <th class="w-32">
                    {{ 'adminTraffic.visits.duration' | translate }}
                  </th>

                  <th>
                    {{ 'adminTraffic.visits.journey' | translate }}
                  </th>

                  <th class="w-24">
                    {{ 'adminTraffic.visits.pages' | translate }}
                  </th>

                  <th class="w-44">
                    {{ 'adminTraffic.visits.location' | translate }}
                  </th>

                  <th class="w-44">
                    {{ 'adminTraffic.visits.device' | translate }}
                  </th>

                  <th class="w-36">
                    {{ 'adminTraffic.visits.browser' | translate }}
                  </th>

                  <th class="w-32">
                    {{ 'adminTraffic.visits.firstVisit' | translate }}
                  </th>
                </tr>
              </ng-template>

              <ng-template #body let-visit>
                <tr>
                  <td>
                    {{ formatDateTime(visit.startedAt) }}
                  </td>

                  <td>
                    <p-tag
                      [value]="formatDuration(visit.durationSeconds)"
                      severity="secondary"
                      [rounded]="true"
                    />
                  </td>

                  <td>
                    <div class="flex flex-col gap-0.5">
                      <code class="text-xs">
                        {{ visit.entryPath || '—' }}
                      </code>

                      @if (
                        visit.exitPath &&
                        visit.exitPath !== visit.entryPath
                      ) {
                        <code class="text-xs app-muted">
                          ↳ {{ visit.exitPath }}
                        </code>
                      }
                    </div>
                  </td>

                  <td>
                    {{ formatNumber(visit.pageViewCount) }}
                  </td>

                  <td>
                    <div class="font-medium">
                      {{ clientCountry(visit.clientInfo) }}
                    </div>

                    <p class="text-xs app-muted">
                      {{ clientPlace(visit.clientInfo) }}
                    </p>
                  </td>

                  <td>
                    <div class="flex items-center gap-2">
                      <i
                        [class]="clientDeviceIcon(visit.clientInfo)"
                        aria-hidden="true"
                      ></i>

                      <div>
                        <div class="font-medium">
                          {{ clientDevice(visit.clientInfo) }}
                        </div>

                        <p class="text-xs app-muted">
                          {{ clientOs(visit.clientInfo) }}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td>
                    {{ clientBrowser(visit.clientInfo) }}
                  </td>

                  <td>
                    @if (visit.firstVisit) {
                      <p-tag
                        severity="success"
                        [value]="
                          'adminTraffic.visits.firstVisit'
                            | translate
                        "
                        [rounded]="true"
                      />
                    } @else {
                      <span class="text-xs app-muted">—</span>
                    }
                  </td>
                </tr>
              </ng-template>

              <ng-template #emptymessage>
                <tr>
                  <td colspan="8">
                    <div
                      class="flex flex-col items-center gap-3
                             py-14 text-center"
                    >
                      <span
                        class="flex h-14 w-14 items-center
                               justify-center rounded-full
                               bg-[var(--app-surface-muted)]"
                      >
                        <i
                          class="pi pi-clock text-2xl app-muted"
                        ></i>
                      </span>

                      <p class="font-semibold">
                        {{ 'adminTraffic.visits.empty' | translate }}
                      </p>

                      <p class="max-w-xs text-sm app-muted">
                        @if (hasFilters()) {
                          {{
                            'adminTraffic.visits.searchEmpty'
                              | translate
                          }}
                        } @else {
                          {{
                            'adminTraffic.visits.emptyHint'
                              | translate
                          }}
                        }
                      </p>
                    </div>
                  </td>
                </tr>
              </ng-template>
            </p-table>

            @if (visitsTotal() > pageSize) {
              <p-paginator
                [rows]="pageSize"
                [totalRecords]="visitsTotal()"
                [first]="visitsPage() * pageSize"
                (onPageChange)="onVisitsPageChange($event)"
                styleClass="rounded-none border-t
                            border-[var(--app-border)]"
              />
            }
          </p-card>
        }

        @case ('downloads') {
          <p-card styleClass="overflow-hidden rounded-2xl">
            <p-table
              [value]="downloads()"
              [loading]="tableLoading()"
              dataKey="id"
              size="small"
              [rowHover]="true"
              [tableStyle]="{ 'min-width': '62rem' }"
            >
              <ng-template #header>
                <tr>
                  <th class="w-44">
                    {{
                      'adminTraffic.downloads.occurredAt'
                        | translate
                    }}
                  </th>

                  <th class="w-44">
                    {{
                      'adminTraffic.downloads.visitor' | translate
                    }}
                  </th>

                  <th class="w-24">
                    {{ 'adminTraffic.downloads.locale' | translate }}
                  </th>

                  <th>
                    {{ 'adminTraffic.downloads.source' | translate }}
                  </th>

                  <th class="w-44">
                    {{
                      'adminTraffic.downloads.location' | translate
                    }}
                  </th>

                  <th class="w-44">
                    {{ 'adminTraffic.downloads.device' | translate }}
                  </th>

                  <th class="w-36">
                    {{ 'adminTraffic.downloads.ip' | translate }}
                  </th>

                  <th class="w-28">
                    {{ 'adminTraffic.visitors.actions' | translate }}
                  </th>
                </tr>
              </ng-template>

              <ng-template #body let-download>
                <tr>
                  <td>
                    {{ formatDateTime(download.occurredAt) }}
                  </td>

                  <td>
                    @if (download.visitorId) {
                      <code
                        class="rounded bg-[var(--app-surface-muted)]
                               px-1.5 py-0.5 text-xs"
                      >
                        {{ shortId(download.visitorId) }}
                      </code>
                    } @else {
                      <span class="text-xs app-muted">
                        {{
                          'adminTraffic.downloads.anonymous'
                            | translate
                        }}
                      </span>
                    }
                  </td>

                  <td>
                    <p-tag
                      [value]="localeLabel(download.locale)"
                      severity="info"
                      [rounded]="true"
                    />
                  </td>

                  <td>
                    <code class="text-xs">
                      {{ download.sourcePath || '—' }}
                    </code>
                  </td>

                  <td>
                    <div class="font-medium">
                      {{ clientCountry(download.clientInfo) }}
                    </div>

                    <p class="text-xs app-muted">
                      {{ clientPlace(download.clientInfo) }}
                    </p>
                  </td>

                  <td>
                    <div class="flex items-center gap-2">
                      <i
                        [class]="
                          clientDeviceIcon(download.clientInfo)
                        "
                        aria-hidden="true"
                      ></i>

                      <div>
                        <div class="font-medium">
                          {{ clientDevice(download.clientInfo) }}
                        </div>

                        <p class="text-xs app-muted">
                          {{ clientOs(download.clientInfo) }}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td>
                    <code class="text-xs">
                      {{ download.clientInfo?.ipAddress || '—' }}
                    </code>
                  </td>

                  <td>
                    @if (download.visitorId) {
                      <p-button
                        icon="pi pi-eye"
                        severity="secondary"
                        [text]="true"
                        [rounded]="true"
                        [ariaLabel]="
                          'adminTraffic.downloads.viewVisitor'
                            | translate
                        "
                        [pTooltip]="
                          'adminTraffic.downloads.viewVisitor'
                            | translate
                        "
                        (onClick)="openVisitorFromDownload(download)"
                      />
                    } @else {
                      <span class="text-xs app-muted">—</span>
                    }
                  </td>
                </tr>
              </ng-template>

              <ng-template #emptymessage>
                <tr>
                  <td colspan="8">
                    <div
                      class="flex flex-col items-center gap-3
                             py-14 text-center"
                    >
                      <span
                        class="flex h-14 w-14 items-center
                               justify-center rounded-full
                               bg-[var(--app-surface-muted)]"
                      >
                        <i
                          class="pi pi-download text-2xl app-muted"
                        ></i>
                      </span>

                      <p class="font-semibold">
                        {{
                          'adminTraffic.downloads.empty' | translate
                        }}
                      </p>

                      <p class="max-w-xs text-sm app-muted">
                        @if (hasFilters()) {
                          {{
                            'adminTraffic.downloads.searchEmpty'
                              | translate
                          }}
                        } @else {
                          {{
                            'adminTraffic.downloads.emptyHint'
                              | translate
                          }}
                        }
                      </p>
                    </div>
                  </td>
                </tr>
              </ng-template>
            </p-table>

            @if (downloadsTotal() > pageSize) {
              <p-paginator
                [rows]="pageSize"
                [totalRecords]="downloadsTotal()"
                [first]="downloadsPage() * pageSize"
                (onPageChange)="onDownloadsPageChange($event)"
                styleClass="rounded-none border-t
                            border-[var(--app-border)]"
              />
            }
          </p-card>
        }
      }

      <ng-template #emptyBlock>
        <div
          class="flex flex-1 flex-col items-center justify-center
                 gap-2 rounded-xl border border-dashed
                 border-[var(--app-border)] px-4 py-10
                 text-center"
        >
          <i class="pi pi-chart-bar text-2xl app-muted"></i>

          <p class="text-sm app-muted">
            {{ 'adminTraffic.noData' | translate }}
          </p>
        </div>
      </ng-template>
    </div>

    <!-- Fiche visiteur -->
    <p-drawer
      [(visible)]="detailVisible"
      position="right"
      [header]="'adminTraffic.detail.title' | translate"
      [style]="{ width: '720px', 'max-width': '100vw' }"
      [blockScroll]="true"
      styleClass="traffic-detail-drawer"
      (onHide)="onDetailHide()"
    >
      @if (detailLoading()) {
        <div class="space-y-4">
          @for (item of [1, 2, 3, 4]; track item) {
            <div
              class="h-24 animate-pulse rounded-2xl
                     bg-[var(--app-surface-muted)]"
            ></div>
          }
        </div>
      } @else {
        @if (detailError(); as error) {
        <p-message severity="error" styleClass="w-full">
          {{ error }}
        </p-message>
      } @else {
        @if (visitorDetail(); as detail) {
        <div class="space-y-6">
          <!-- Synthèse -->
          <section
            class="rounded-2xl border border-[var(--app-border)]
                   bg-[var(--app-surface-muted)] p-4"
          >
            <div
              class="flex flex-wrap items-start justify-between gap-4"
            >
              <div>
                <div class="flex items-center gap-2">
                  <code class="text-sm">
                    {{ shortId(detail.visitor.id) }}
                  </code>

                  <p-tag
                    [severity]="
                      detail.visitor.returning ? 'info' : 'success'
                    "
                    [value]="
                      (detail.visitor.returning
                        ? 'adminTraffic.visitors.returning'
                        : 'adminTraffic.visitors.new'
                      ) | translate
                    "
                    [rounded]="true"
                  />
                </div>

                <p class="mt-2 text-xs app-muted">
                  {{ 'adminTraffic.detail.firstSeen' | translate }} :
                  {{ formatDateTime(detail.visitor.firstSeenAt) }}
                </p>

                <p class="text-xs app-muted">
                  {{ 'adminTraffic.detail.lastSeen' | translate }} :
                  {{ formatDateTime(detail.visitor.lastSeenAt) }}
                </p>
              </div>

              <div class="grid grid-cols-3 gap-3 text-center">
                <div>
                  <div class="text-xl font-bold">
                    {{ detail.visitor.sessionCount }}
                  </div>

                  <div class="text-[11px] app-muted">
                    {{ 'adminTraffic.detail.sessions' | translate }}
                  </div>
                </div>

                <div>
                  <div class="text-xl font-bold">
                    {{ detail.visitor.pageViewCount }}
                  </div>

                  <div class="text-[11px] app-muted">
                    {{ 'adminTraffic.detail.pageViews' | translate }}
                  </div>
                </div>

                <div>
                  <div class="text-xl font-bold">
                    {{ detail.visitor.downloadCount }}
                  </div>

                  <div class="text-[11px] app-muted">
                    {{
                      'adminTraffic.detail.downloadCount'
                        | translate
                    }}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- Informations techniques -->
          <section>
            <h3 class="text-sm font-semibold uppercase
                       tracking-wide app-muted">
              {{ 'adminTraffic.detail.technical' | translate }}
            </h3>

            <dl class="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <dt class="text-[11px] uppercase app-muted">
                  {{ 'adminTraffic.detail.ip' | translate }}
                </dt>

                <dd class="mt-0.5 text-sm">
                  {{ detail.visitor.ipAddress || '—' }}
                </dd>
              </div>

              <div>
                <dt class="text-[11px] uppercase app-muted">
                  {{ 'adminTraffic.detail.location' | translate }}
                </dt>

                <dd class="mt-0.5 text-sm">
                  {{
                    countryLine(
                      detail.visitor.country,
                      detail.visitor.countryCode
                    )
                  }}

                  @if (
                    detail.visitor.city ||
                    detail.visitor.region
                  ) {
                    · {{ clientPlaceFrom(detail.visitor) }}
                  }
                </dd>
              </div>

              <div>
                <dt class="text-[11px] uppercase app-muted">
                  {{ 'adminTraffic.detail.device' | translate }}
                </dt>

                <dd class="mt-0.5 text-sm">
                  {{
                    deviceName(
                      detail.visitor.deviceBrand,
                      detail.visitor.deviceModel,
                      detail.visitor.deviceType
                    )
                  }}
                </dd>
              </div>

              <div>
                <dt class="text-[11px] uppercase app-muted">
                  {{ 'adminTraffic.detail.os' | translate }}
                </dt>

                <dd class="mt-0.5 text-sm">
                  {{
                    osLabel(
                      detail.visitor.os,
                      detail.visitor.osVersion
                    )
                  }}
                </dd>
              </div>

              <div>
                <dt class="text-[11px] uppercase app-muted">
                  {{ 'adminTraffic.detail.browser' | translate }}
                </dt>

                <dd class="mt-0.5 text-sm">
                  {{
                    browserLabel(
                      detail.visitor.browser,
                      detail.visitor.browserVersion
                    )
                  }}
                </dd>
              </div>

              <div>
                <dt class="text-[11px] uppercase app-muted">
                  {{ 'adminTraffic.detail.language' | translate }}
                </dt>

                <dd class="mt-0.5 text-sm">
                  {{ detail.visitor.language || '—' }}
                </dd>
              </div>

              <div>
                <dt class="text-[11px] uppercase app-muted">
                  {{ 'adminTraffic.detail.timezone' | translate }}
                </dt>

                <dd class="mt-0.5 text-sm">
                  {{ detail.visitor.timezone || '—' }}
                </dd>
              </div>

              <div>
                <dt class="text-[11px] uppercase app-muted">
                  {{ 'adminTraffic.detail.screen' | translate }}
                </dt>

                <dd class="mt-0.5 text-sm">
                  @if (
                    detail.visitor.screenWidth &&
                    detail.visitor.screenHeight
                  ) {
                    {{ detail.visitor.screenWidth }} ×
                    {{ detail.visitor.screenHeight }}
                  } @else {
                    —
                  }
                </dd>
              </div>
            </dl>
          </section>

          <!-- Historique des visites -->
          <section>
            <h3 class="text-sm font-semibold uppercase
                       tracking-wide app-muted">
              {{ 'adminTraffic.detail.history' | translate }}
            </h3>

            @if (detail.sessions.length) {
              <div class="mt-3 space-y-2">
                @for (
                  session of detail.sessions;
                  track session.id
                ) {
                  <article
                    class="rounded-xl border
                           border-[var(--app-border)] p-3"
                  >
                    <div
                      class="flex flex-wrap items-center
                             justify-between gap-2"
                    >
                      <div class="font-medium">
                        {{ formatDateTime(session.startedAt) }}
                      </div>

                      <p-tag
                        [value]="
                          formatDuration(session.durationSeconds)
                        "
                        severity="secondary"
                        [rounded]="true"
                      />
                    </div>

                    <p class="mt-1 text-xs app-muted">
                      {{ session.entryPath || '—' }}
                      →
                      {{ session.exitPath || '—' }}
                    </p>

                    <div
                      class="mt-2 flex flex-wrap items-center gap-2
                             text-[11px]"
                    >
                      <span
                        class="rounded-full
                               bg-[var(--app-surface-muted)]
                               px-2 py-0.5 app-muted"
                      >
                        {{
                          'adminTraffic.visits.pageCount'
                            | translate : {
                                count: session.pageViewCount
                              }
                        }}
                      </span>

                      @if (session.firstVisit) {
                        <p-tag
                          severity="success"
                          [value]="
                            'adminTraffic.visits.firstVisit'
                              | translate
                          "
                          [rounded]="true"
                        />
                      }
                    </div>
                  </article>
                }
              </div>
            } @else {
              <p class="mt-2 text-sm app-muted">
                {{ 'adminTraffic.detail.noSessions' | translate }}
              </p>
            }
          </section>

          <!-- Pages consultées -->
          <section>
            <h3 class="text-sm font-semibold uppercase
                       tracking-wide app-muted">
              {{ 'adminTraffic.detail.pages' | translate }}
            </h3>

            @if (detail.events.length) {
              <ul
                class="mt-2 divide-y divide-[var(--app-border)]"
              >
                @for (event of detail.events; track event.id) {
                  <li
                    class="flex items-start justify-between gap-3
                           py-2"
                  >
                    <div class="min-w-0">
                      <code class="text-xs">
                        {{ event.path }}
                      </code>

                      @if (event.title) {
                        <p class="truncate text-xs app-muted">
                          {{ event.title }}
                        </p>
                      }
                    </div>

                    <span class="shrink-0 text-[11px] app-muted">
                      {{ formatDateTime(event.occurredAt) }}
                    </span>
                  </li>
                }
              </ul>
            } @else {
              <p class="mt-2 text-sm app-muted">
                {{ 'adminTraffic.detail.noPages' | translate }}
              </p>
            }
          </section>

          <!-- Téléchargements -->
          <section>
            <h3 class="text-sm font-semibold uppercase
                       tracking-wide app-muted">
              {{ 'adminTraffic.detail.downloads' | translate }}
            </h3>

            @if (detail.downloads.length) {
              <ul
                class="mt-2 divide-y divide-[var(--app-border)]"
              >
                @for (
                  download of detail.downloads;
                  track download.id
                ) {
                  <li
                    class="flex items-center justify-between gap-3
                           py-2"
                  >
                    <div class="flex items-center gap-2">
                      <p-tag
                        [value]="localeLabel(download.locale)"
                        severity="info"
                        [rounded]="true"
                      />

                      <code class="text-xs">
                        {{ download.sourcePath || '—' }}
                      </code>
                    </div>

                    <span class="text-[11px] app-muted">
                      {{ formatDateTime(download.occurredAt) }}
                    </span>
                  </li>
                }
              </ul>
            } @else {
              <p class="mt-2 text-sm app-muted">
                {{ 'adminTraffic.detail.noDownloads' | translate }}
              </p>
            }
          </section>
        </div>
      }
      }
      }

      <ng-template #footer>
        <div class="flex items-center justify-between gap-2">
          <p-button
            icon="pi pi-trash"
            severity="danger"
            [label]="'adminTraffic.detail.delete' | translate"
            [disabled]="!visitorDetail()"
            [loading]="
              deletingId() === visitorDetail()?.visitor?.id
            "
            (onClick)="confirmDeleteDetail()"
          />

          <p-button
            severity="secondary"
            [label]="'adminTraffic.detail.close' | translate"
            (onClick)="detailVisible = false"
          />
        </div>
      </ng-template>
    </p-drawer>

    <p-confirmdialog styleClass="rounded-2xl" />
  `
})
export class TrafficAdminComponent implements OnInit {
  private readonly traffic = inject(TrafficService);
  private readonly translate = inject(TranslateService);
  private readonly language = inject(LanguageService);
  private readonly theme = inject(ThemeService);
  private readonly messageService = inject(MessageService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly pageSize = 10;
  readonly today = new Date();

  readonly tabs: TabDefinition[] = [
    {
      key: 'visitors',
      labelKey: 'adminTraffic.tabs.visitors',
      icon: 'pi pi-users'
    },
    {
      key: 'visits',
      labelKey: 'adminTraffic.tabs.visits',
      icon: 'pi pi-clock'
    },
    {
      key: 'downloads',
      labelKey: 'adminTraffic.tabs.downloads',
      icon: 'pi pi-download'
    }
  ];

  // ----------------------------------------------------------------
  // État
  // ----------------------------------------------------------------
  readonly stats = signal<TrafficStats | null>(null);
  readonly statsLoading = signal(true);
  readonly statsError = signal<string | null>(null);
  readonly lastUpdated = signal<Date | null>(null);

  readonly filterOptions = signal<TrafficFilterOptions>({
    countries: [],
    browsers: [],
    operatingSystems: [],
    devices: [],
    locales: []
  });

  readonly activeTab = signal<TrafficTab>('visitors');

  readonly visitors = signal<VisitorSummary[]>([]);
  readonly visits = signal<VisitorSession[]>([]);
  readonly downloads = signal<CvDownload[]>([]);

  readonly tableLoading = signal(false);
  readonly tableError = signal<string | null>(null);

  readonly visitorsPage = signal(0);
  readonly visitsPage = signal(0);
  readonly downloadsPage = signal(0);

  readonly visitorsTotal = signal(0);
  readonly visitsTotal = signal(0);
  readonly downloadsTotal = signal(0);

  detailVisible = false;
  readonly detailLoading = signal(false);
  readonly detailError = signal<string | null>(null);
  readonly visitorDetail = signal<VisitorDetail | null>(null);
  readonly deletingId = signal<string | null>(null);

  // ----------------------------------------------------------------
  // Filtres
  // ----------------------------------------------------------------
  readonly searchControl = new FormControl<string>('', {
    nonNullable: true
  });

  readonly countryControl = new FormControl<string>('', {
    nonNullable: true
  });

  readonly deviceControl = new FormControl<DeviceType | ''>('', {
    nonNullable: true
  });

  readonly browserControl = new FormControl<string>('', {
    nonNullable: true
  });

  readonly osControl = new FormControl<string>('', {
    nonNullable: true
  });

  readonly returningControl = new FormControl<
    '' | 'true' | 'false'
  >('', { nonNullable: true });

  readonly localeControl = new FormControl<string>('', {
    nonNullable: true
  });

  readonly dateRangeControl = new FormControl<Date[] | null>(null);

  // ----------------------------------------------------------------
  // Tickets de requêtes
  // ----------------------------------------------------------------
  private statsTicket = 0;
  private tableTicket = 0;
  private detailTicket = 0;

  // ----------------------------------------------------------------
  // Computed
  // ----------------------------------------------------------------
  private readonly chartTheme = computed<ChartTheme>(() => {
    const dark = this.theme.isDark();

    return {
      text: dark ? '#e2e8f0' : '#334155',
      muted: dark ? '#94a3b8' : '#64748b',
      grid: dark
        ? 'rgba(148, 163, 184, 0.16)'
        : 'rgba(148, 163, 184, 0.28)',
      border: dark ? '#334155' : '#e2e8f0',
      surface: dark ? '#111827' : '#ffffff'
    };
  });

  readonly lastUpdatedLabel = computed(() => {
    const date = this.lastUpdated();

    if (!date) {
      return '';
    }

    return new Intl.DateTimeFormat(this.language.current(), {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(date);
  });

  readonly kpis = computed<KpiCard[]>(() => {
    const stats = this.stats();

    if (!stats) {
      return [];
    }

    this.language.current();

    const period = stats.period;
    const number = (value: number) => this.formatNumber(value);

    return [
      {
        labelKey: 'adminTraffic.kpi.visitors',
        hintKey: 'adminTraffic.kpiHint.visitors',
        value: number(period.visitors),
        icon: 'pi pi-users',
        iconClass: KPI_TONES[0]
      },
      {
        labelKey: 'adminTraffic.kpi.newVisitors',
        hintKey: 'adminTraffic.kpiHint.newVisitors',
        value: number(period.newVisitors),
        icon: 'pi pi-user-plus',
        iconClass: KPI_TONES[1]
      },
      {
        labelKey: 'adminTraffic.kpi.returningVisitors',
        hintKey: 'adminTraffic.kpiHint.returningVisitors',
        value: number(period.returningVisitors),
        icon: 'pi pi-refresh',
        iconClass: KPI_TONES[2]
      },
      {
        labelKey: 'adminTraffic.kpi.visits',
        hintKey: 'adminTraffic.kpiHint.visits',
        value: number(period.visits),
        icon: 'pi pi-clock',
        iconClass: KPI_TONES[3]
      },
      {
        labelKey: 'adminTraffic.kpi.pageViews',
        hintKey: 'adminTraffic.kpiHint.pageViews',
        value: number(period.pageViews),
        icon: 'pi pi-eye',
        iconClass: KPI_TONES[4]
      },
      {
        labelKey: 'adminTraffic.kpi.downloads',
        hintKey: 'adminTraffic.kpiHint.downloads',
        value: number(period.downloads),
        icon: 'pi pi-download',
        iconClass: KPI_TONES[5]
      },
      {
        labelKey: 'adminTraffic.kpi.uniqueDownloaders',
        hintKey: 'adminTraffic.kpiHint.uniqueDownloaders',
        value: number(period.uniqueDownloaders),
        icon: 'pi pi-file-pdf',
        iconClass: KPI_TONES[6]
      },
      {
        labelKey: 'adminTraffic.kpi.avgVisits',
        hintKey: 'adminTraffic.kpiHint.avgVisits',
        value: period.averageVisitsPerVisitor.toFixed(1),
        icon: 'pi pi-chart-line',
        iconClass: KPI_TONES[7]
      }
    ];
  });

  readonly countryOptions = computed(() => {
    this.language.current();

    return [
      {
        label: this.translate.instant(
          'adminTraffic.allCountries'
        ),
        value: ''
      },
      ...this.filterOptions().countries.map(country => ({
        label: country.label,
        value: country.key
      }))
    ];
  });

  readonly deviceOptions = computed(() => {
    this.language.current();

    return [
      {
        label: this.translate.instant('adminTraffic.allDevices'),
        value: ''
      },
      ...(['DESKTOP', 'MOBILE', 'TABLET', 'BOT', 'OTHER'] as DeviceType[]).map(
        device => ({
          label: this.deviceLabel(device),
          value: device
        })
      )
    ];
  });

  readonly browserOptions = computed(() => {
    this.language.current();

    return [
      {
        label: this.translate.instant('adminTraffic.allBrowsers'),
        value: ''
      },
      ...this.filterOptions().browsers.map(browser => ({
        label: browser,
        value: browser
      }))
    ];
  });

  readonly systemOptions = computed(() => {
    this.language.current();

    return [
      {
        label: this.translate.instant('adminTraffic.allSystems'),
        value: ''
      },
      ...this.filterOptions().operatingSystems.map(system => ({
        label: system,
        value: system
      }))
    ];
  });

  readonly returningOptions = computed(() => {
    this.language.current();

    return [
      {
        label: this.translate.instant(
          'adminTraffic.allVisitors'
        ),
        value: ''
      },
      {
        label: this.translate.instant('adminTraffic.visitors.new'),
        value: 'false'
      },
      {
        label: this.translate.instant(
          'adminTraffic.visitors.returning'
        ),
        value: 'true'
      }
    ];
  });

  readonly localeOptions = computed(() => {
    this.language.current();

    return [
      {
        label: this.translate.instant('adminTraffic.allLocales'),
        value: ''
      },
      ...this.filterOptions().locales.map(locale => ({
        label: locale.toUpperCase(),
        value: locale
      }))
    ];
  });

  readonly trendChart = computed<ChartConfiguration>(() => {
    this.language.current();

    const points = this.stats()?.daily ?? [];
    const theme = this.chartTheme();

    return {
      type: 'line',
      data: {
        labels: points.map(point => this.dayLabel(point.date)),
        datasets: [
          {
            label: this.translate.instant(
              'adminTraffic.charts.series.visitors'
            ),
            data: points.map(point => point.visitors),
            borderColor: '#6366f1',
            backgroundColor: 'rgba(99, 102, 241, 0.12)',
            pointBackgroundColor: '#6366f1',
            pointBorderColor: '#6366f1',
            pointRadius: 2.5,
            pointHoverRadius: 5,
            borderWidth: 2,
            fill: true,
            tension: 0.35
          },
          {
            label: this.translate.instant(
              'adminTraffic.charts.series.visits'
            ),
            data: points.map(point => point.visits),
            borderColor: '#22c55e',
            backgroundColor: 'rgba(34, 197, 94, 0.10)',
            pointBackgroundColor: '#22c55e',
            pointBorderColor: '#22c55e',
            pointRadius: 2.5,
            pointHoverRadius: 5,
            borderWidth: 2,
            fill: true,
            tension: 0.35
          },
          {
            label: this.translate.instant(
              'adminTraffic.charts.series.pageViews'
            ),
            data: points.map(point => point.pageViews),
            borderColor: '#0ea5e9',
            backgroundColor: 'rgba(14, 165, 233, 0.10)',
            pointBackgroundColor: '#0ea5e9',
            pointBorderColor: '#0ea5e9',
            pointRadius: 2.5,
            pointHoverRadius: 5,
            borderWidth: 2,
            fill: true,
            tension: 0.35
          },
          {
            label: this.translate.instant(
              'adminTraffic.charts.series.downloads'
            ),
            data: points.map(point => point.downloads),
            borderColor: '#f59e0b',
            backgroundColor: 'rgba(245, 158, 11, 0.10)',
            pointBackgroundColor: '#f59e0b',
            pointBorderColor: '#f59e0b',
            pointRadius: 2.5,
            pointHoverRadius: 5,
            borderWidth: 2,
            fill: true,
            tension: 0.35
          }
        ]
      },
      options: this.lineOptions(theme)
    } as ChartConfiguration;
  });

  readonly countryChart = computed<ChartConfiguration>(() => {
    this.language.current();

    return this.horizontalBarChart(
      this.top(this.stats()?.countries, 8),
      '#6366f1',
      this.translate.instant(
        'adminTraffic.charts.series.visitors'
      )
    );
  });

  readonly deviceChart = computed<ChartConfiguration>(() => {
    this.language.current();

    const points = this.top(this.stats()?.devices, 6);

    return this.doughnutChart(
      points,
      points.map(point => this.deviceLabel(point.key as DeviceType))
    );
  });

  readonly browserChart = computed<ChartConfiguration>(() => {
    this.language.current();

    return this.doughnutChart(
      this.top(this.stats()?.browsers, 6)
    );
  });

  readonly systemChart = computed<ChartConfiguration>(() => {
    this.language.current();

    return this.horizontalBarChart(
      this.top(this.stats()?.operatingSystems, 6),
      '#0ea5e9',
      this.translate.instant(
        'adminTraffic.charts.series.pageViews'
      )
    );
  });

  readonly pageChart = computed<ChartConfiguration>(() => {
    this.language.current();

    return this.horizontalBarChart(
      this.top(this.stats()?.pages, 8),
      '#22c55e',
      this.translate.instant(
        'adminTraffic.charts.series.pageViews'
      )
    );
  });

  readonly referrerChart = computed<ChartConfiguration>(() => {
    this.language.current();

    return this.horizontalBarChart(
      this.top(this.stats()?.referrers, 6),
      '#a855f7',
      this.translate.instant(
        'adminTraffic.charts.series.visits'
      )
    );
  });

  // ----------------------------------------------------------------
  // Cycle de vie
  // ----------------------------------------------------------------
  ngOnInit(): void {
    this.loadStats();
    this.loadFilterOptions();
    this.loadVisitors();

    this.searchControl.valueChanges
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.resetCurrentPage();
        this.loadCurrentTable();
      });

    const filters: AbstractControl[] = [
      this.countryControl,
      this.deviceControl,
      this.browserControl,
      this.osControl,
      this.returningControl,
      this.localeControl
    ];

    filters.forEach(control => {
      control.valueChanges
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => {
          this.resetCurrentPage();
          this.loadCurrentTable();
        });
    });
  }

  // ----------------------------------------------------------------
  // Chargements
  // ----------------------------------------------------------------
  refreshAll(): void {
    this.loadFilterOptions();
    this.loadStats();
    this.loadCurrentTable();
  }

  private loadStats(): void {
    const ticket = ++this.statsTicket;
    const range = this.dateParams();

    this.statsLoading.set(true);
    this.statsError.set(null);

    this.traffic
      .getStats(range.from, range.to)
      .pipe(
        finalize(() => {
          if (ticket === this.statsTicket) {
            this.statsLoading.set(false);
          }
        })
      )
      .subscribe({
        next: stats => {
          if (ticket !== this.statsTicket) {
            return;
          }

          this.stats.set(stats);
          this.lastUpdated.set(new Date());
        },
        error: (error: unknown) => {
          if (ticket !== this.statsTicket) {
            return;
          }

          this.statsError.set(this.errorMessage(error));
        }
      });
  }

  private loadFilterOptions(): void {
    this.traffic.getFilterOptions().subscribe({
      next: options => this.filterOptions.set(options),
      error: () => {
        // Les filtres restent utilisables avec les valeurs par défaut.
      }
    });
  }

  private loadCurrentTable(): void {
    switch (this.activeTab()) {
      case 'visits':
        this.loadVisits();
        break;
      case 'downloads':
        this.loadDownloads();
        break;
      default:
        this.loadVisitors();
        break;
    }
  }

  private loadVisitors(): void {
    const ticket = ++this.tableTicket;

    this.tableLoading.set(true);
    this.tableError.set(null);

    const range = this.dateParams();
    const query: TrafficTableQuery = {
      page: this.visitorsPage(),
      size: this.pageSize,
      search: this.searchValue(),
      country: this.countryValue(),
      device: this.deviceValue(),
      browser: this.browserValue(),
      os: this.osValue(),
      returning: this.returningValue(),
      from: range.from,
      to: range.to
    };

    this.traffic
      .getVisitors(query)
      .pipe(
        finalize(() => {
          if (ticket === this.tableTicket) {
            this.tableLoading.set(false);
          }
        })
      )
      .subscribe({
        next: page => {
          if (ticket !== this.tableTicket) {
            return;
          }

          this.visitors.set(page.content);
          this.visitorsTotal.set(page.totalElements);
        },
        error: (error: unknown) => {
          if (ticket !== this.tableTicket) {
            return;
          }

          this.tableError.set(this.errorMessage(error));
        }
      });
  }

  private loadVisits(): void {
    const ticket = ++this.tableTicket;

    this.tableLoading.set(true);
    this.tableError.set(null);

    const range = this.dateParams();
    const query: TrafficTableQuery = {
      page: this.visitsPage(),
      size: this.pageSize,
      search: this.searchValue(),
      country: this.countryValue(),
      device: this.deviceValue(),
      browser: this.browserValue(),
      os: this.osValue(),
      from: range.from,
      to: range.to
    };

    this.traffic
      .getVisits(query)
      .pipe(
        finalize(() => {
          if (ticket === this.tableTicket) {
            this.tableLoading.set(false);
          }
        })
      )
      .subscribe({
        next: page => {
          if (ticket !== this.tableTicket) {
            return;
          }

          this.visits.set(page.content);
          this.visitsTotal.set(page.totalElements);
        },
        error: (error: unknown) => {
          if (ticket !== this.tableTicket) {
            return;
          }

          this.tableError.set(this.errorMessage(error));
        }
      });
  }

  private loadDownloads(): void {
    const ticket = ++this.tableTicket;

    this.tableLoading.set(true);
    this.tableError.set(null);

    const range = this.dateParams();
    const query: TrafficTableQuery = {
      page: this.downloadsPage(),
      size: this.pageSize,
      search: this.searchValue(),
      country: this.countryValue(),
      device: this.deviceValue(),
      locale: this.localeValue(),
      from: range.from,
      to: range.to
    };

    this.traffic
      .getDownloads(query)
      .pipe(
        finalize(() => {
          if (ticket === this.tableTicket) {
            this.tableLoading.set(false);
          }
        })
      )
      .subscribe({
        next: page => {
          if (ticket !== this.tableTicket) {
            return;
          }

          this.downloads.set(page.content);
          this.downloadsTotal.set(page.totalElements);
        },
        error: (error: unknown) => {
          if (ticket !== this.tableTicket) {
            return;
          }

          this.tableError.set(this.errorMessage(error));
        }
      });
  }

  // ----------------------------------------------------------------
  // Actions de filtre
  // ----------------------------------------------------------------
  applyDateRange(): void {
    this.resetAllPages();
    this.loadStats();
    this.loadCurrentTable();
  }

  resetFilters(): void {
    this.searchControl.setValue('', { emitEvent: false });
    this.countryControl.setValue('', { emitEvent: false });
    this.deviceControl.setValue('', { emitEvent: false });
    this.browserControl.setValue('', { emitEvent: false });
    this.osControl.setValue('', { emitEvent: false });
    this.returningControl.setValue('', { emitEvent: false });
    this.localeControl.setValue('', { emitEvent: false });
    this.dateRangeControl.setValue(null, { emitEvent: false });

    this.resetAllPages();
    this.loadStats();
    this.loadCurrentTable();
  }

  selectTab(tab: TrafficTab): void {
    if (this.activeTab() === tab) {
      return;
    }

    this.activeTab.set(tab);
    this.loadCurrentTable();
  }

  onVisitorsPageChange(event: PaginatorState): void {
    this.visitorsPage.set(event.page ?? 0);
    this.loadVisitors();
  }

  onVisitsPageChange(event: PaginatorState): void {
    this.visitsPage.set(event.page ?? 0);
    this.loadVisits();
  }

  onDownloadsPageChange(event: PaginatorState): void {
    this.downloadsPage.set(event.page ?? 0);
    this.loadDownloads();
  }

  tabTotal(tab: TrafficTab): number {
    switch (tab) {
      case 'visits':
        return this.visitsTotal();
      case 'downloads':
        return this.downloadsTotal();
      default:
        return this.visitorsTotal();
    }
  }

  hasFilters(): boolean {
    return (
      this.searchValue() !== undefined ||
      this.countryValue() !== undefined ||
      this.deviceValue() !== undefined ||
      this.browserValue() !== undefined ||
      this.osValue() !== undefined ||
      this.returningValue() !== undefined ||
      this.localeValue() !== undefined ||
      this.dateParams().from !== undefined
    );
  }

  // ----------------------------------------------------------------
  // Fiche et suppression
  // ----------------------------------------------------------------
  openVisitor(id: string): void {
    const ticket = ++this.detailTicket;

    this.detailVisible = true;
    this.detailLoading.set(true);
    this.detailError.set(null);
    this.visitorDetail.set(null);

    this.traffic
      .getVisitorDetail(id)
      .pipe(
        finalize(() => {
          if (ticket === this.detailTicket) {
            this.detailLoading.set(false);
          }
        })
      )
      .subscribe({
        next: detail => {
          if (ticket !== this.detailTicket) {
            return;
          }

          this.visitorDetail.set(detail);
        },
        error: (error: unknown) => {
          if (ticket !== this.detailTicket) {
            return;
          }

          this.detailError.set(
            this.translate.instant('adminTraffic.detail.error') +
              ' ' +
              this.errorMessage(error)
          );
        }
      });
  }

  onDetailHide(): void {
    this.detailTicket++;
    this.visitorDetail.set(null);
    this.detailError.set(null);
    this.detailLoading.set(false);
  }

  openVisitorFromDownload(download: CvDownload): void {
    if (download.visitorId) {
      this.openVisitor(download.visitorId);
    }
  }

  confirmDeleteVisitor(visitor: VisitorSummary): void {
    this.confirmation.confirm({
      header: this.translate.instant(
        'adminTraffic.visitors.deleteTitle'
      ),
      message: this.translate.instant(
        'adminTraffic.visitors.deleteQuestion',
        { id: this.shortId(visitor.id) }
      ),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant(
        'adminTraffic.visitors.delete'
      ),
      rejectLabel: this.translate.instant(
        'adminTraffic.visitors.cancel'
      ),
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => this.deleteVisitor(visitor.id)
    });
  }

  confirmDeleteDetail(): void {
    const detail = this.visitorDetail();

    if (!detail) {
      return;
    }

    this.confirmDeleteVisitor(detail.visitor);
  }

  private deleteVisitor(id: string): void {
    if (this.deletingId()) {
      return;
    }

    this.deletingId.set(id);

    this.traffic
      .deleteVisitor(id)
      .pipe(
        finalize(() => this.deletingId.set(null))
      )
      .subscribe({
        next: () => {
          this.messageService.add({
            severity: 'success',
            summary: this.translate.instant(
              'adminTraffic.success'
            ),
            detail: this.translate.instant(
              'adminTraffic.visitors.deleted'
            ),
            life: 3500
          });

          if (
            this.visitorDetail()?.visitor.id === id
          ) {
            this.detailVisible = false;
          }

          this.loadStats();
          this.loadCurrentTable();
        },
        error: (error: unknown) => {
          this.messageService.add({
            severity: 'error',
            summary: this.translate.instant(
              'adminTraffic.error'
            ),
            detail: this.errorMessage(error),
            life: 6000
          });
        }
      });
  }

  // ----------------------------------------------------------------
  // Helpers de filtres
  // ----------------------------------------------------------------
  private searchValue(): string | undefined {
    return this.searchControl.value.trim() || undefined;
  }

  private countryValue(): string | undefined {
    return this.countryControl.value || undefined;
  }

  private deviceValue(): DeviceType | undefined {
    return this.deviceControl.value || undefined;
  }

  private browserValue(): string | undefined {
    return this.browserControl.value || undefined;
  }

  private osValue(): string | undefined {
    return this.osControl.value || undefined;
  }

  private localeValue(): string | undefined {
    return this.localeControl.value || undefined;
  }

  private returningValue(): boolean | undefined {
    if (this.returningControl.value === 'true') {
      return true;
    }

    if (this.returningControl.value === 'false') {
      return false;
    }

    return undefined;
  }

  private dateParams(): { from?: string; to?: string } {
    const value = this.dateRangeControl.value;

    if (!value || value.length === 0) {
      return {};
    }

    const start = value[0];
    const end = value[value.length - 1] ?? start;

    return {
      from: this.toIsoDate(start),
      to: this.toIsoDate(end)
    };
  }

  private resetCurrentPage(): void {
    switch (this.activeTab()) {
      case 'visits':
        this.visitsPage.set(0);
        break;
      case 'downloads':
        this.downloadsPage.set(0);
        break;
      default:
        this.visitorsPage.set(0);
        break;
    }
  }

  private resetAllPages(): void {
    this.visitorsPage.set(0);
    this.visitsPage.set(0);
    this.downloadsPage.set(0);
  }

  private toIsoDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  // ----------------------------------------------------------------
  // Configurations de graphiques
  // ----------------------------------------------------------------
  private lineOptions(theme: ChartTheme): ChartOptions<'line'> {
    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: this.legendLabels(theme)
        },
        tooltip: this.tooltipOptions(theme)
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: theme.muted,
            maxRotation: 0,
            autoSkipPadding: 16,
            font: { family: 'Inter', size: 11 }
          }
        },
        y: {
          beginAtZero: true,
          grid: {
            color: theme.grid,
            drawTicks: false
          },
          border: { display: false },
          ticks: {
            color: theme.muted,
            precision: 0,
            padding: 8,
            font: { family: 'Inter', size: 11 }
          }
        }
      }
    };
  }

  private doughnutChart(
    points: TrafficBreakdownPoint[],
    labels?: string[]
  ): ChartConfiguration {
    const theme = this.chartTheme();

    return {
      type: 'doughnut',
      data: {
        labels: labels ?? points.map(point => point.label),
        datasets: [
          {
            data: points.map(point => point.value),
            backgroundColor: points.map(
              (_, index) =>
                CHART_COLORS[index % CHART_COLORS.length]
            ),
            borderWidth: 0,
            hoverOffset: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: this.legendLabels(theme)
          },
          tooltip: this.tooltipOptions(theme)
        }
      }
    } as ChartConfiguration;
  }

  private horizontalBarChart(
    points: TrafficBreakdownPoint[],
    color: string,
    datasetLabel: string
  ): ChartConfiguration {
    const theme = this.chartTheme();

    return {
      type: 'bar',
      data: {
        labels: points.map(point => point.label),
        datasets: [
          {
            label: datasetLabel,
            data: points.map(point => point.value),
            backgroundColor: color,
            borderRadius: 6,
            barThickness: 14
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        plugins: {
          legend: { display: false },
          tooltip: this.tooltipOptions(theme)
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: {
              color: theme.grid,
              drawTicks: false
            },
            border: { display: false },
            ticks: {
              color: theme.muted,
              precision: 0,
              padding: 6,
              font: { family: 'Inter', size: 11 }
            }
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: theme.muted,
              font: { family: 'Inter', size: 11 }
            }
          }
        }
      }
    } as ChartConfiguration;
  }

  private legendLabels(theme: ChartTheme) {
    return {
      color: theme.text,
      usePointStyle: true,
      boxWidth: 8,
      boxHeight: 8,
      padding: 16,
      font: { family: 'Inter', size: 11 }
    };
  }

  private tooltipOptions(theme: ChartTheme) {
    return {
      backgroundColor: theme.surface,
      titleColor: theme.text,
      bodyColor: theme.text,
      borderColor: theme.border,
      borderWidth: 1,
      padding: 10,
      cornerRadius: 8,
      displayColors: true,
      boxWidth: 8,
      boxHeight: 8
    };
  }

  private top(
    points: TrafficBreakdownPoint[] | undefined,
    limit: number
  ): TrafficBreakdownPoint[] {
    return [...(points ?? [])]
      .sort((a, b) => b.value - a.value)
      .slice(0, limit);
  }

  totalOf(points: TrafficBreakdownPoint[] | undefined): number {
    return (points ?? []).reduce(
      (total, point) => total + point.value,
      0
    );
  }

  hasPoints(points: unknown[] | undefined): boolean {
    return (points ?? []).length > 0;
  }

  // ----------------------------------------------------------------
  // Helpers d'affichage
  // ----------------------------------------------------------------
  formatNumber(value: number): string {
    return new Intl.NumberFormat(
      this.language.current()
    ).format(value);
  }

  formatDateTime(value: string | null): string {
    if (!value) {
      return '—';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return '—';
    }

    return new Intl.DateTimeFormat(this.language.current(), {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(date);
  }

  formatDuration(seconds: number): string {
    if (!seconds || seconds < 1) {
      return `0${this.translate.instant(
        'adminTraffic.units.seconds'
      )}`;
    }

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remaining = seconds % 60;
    const parts: string[] = [];

    if (hours > 0) {
      parts.push(
        `${hours}${this.translate.instant(
          'adminTraffic.units.hours'
        )}`
      );
    }

    if (minutes > 0) {
      parts.push(
        `${minutes}${this.translate.instant(
          'adminTraffic.units.minutes'
        )}`
      );
    }

    if (remaining > 0 && hours === 0) {
      parts.push(
        `${remaining}${this.translate.instant(
          'adminTraffic.units.seconds'
        )}`
      );
    }

    return parts.join(' ') || '—';
  }

  shortId(id: string | null | undefined): string {
    return id ? id.slice(0, 8) : '—';
  }

  localeLabel(locale: string | null): string {
    return locale ? locale.toUpperCase() : '—';
  }

  countryLine(
    country: string | null,
    countryCode: string | null
  ): string {
    const flag = this.countryFlag(countryCode);
    const label = country || countryCode;

    return [flag, label].filter(Boolean).join(' ') || '—';
  }

  placeLine(
    city: string | null,
    region: string | null
  ): string {
    return [city, region].filter(Boolean).join(', ') || '—';
  }

  clientCountry(info: ClientInfo | null): string {
    return this.countryLine(
      info?.country ?? null,
      info?.countryCode ?? null
    );
  }

  clientPlace(info: ClientInfo | null): string {
    return this.placeLine(
      info?.city ?? null,
      info?.region ?? null
    );
  }

  clientPlaceFrom(visitor: VisitorSummary): string {
    return this.placeLine(visitor.city, visitor.region);
  }

  deviceLabel(type: DeviceType | null): string {
    switch (type) {
      case 'DESKTOP':
        return this.translate.instant(
          'adminTraffic.devices.desktop'
        );
      case 'MOBILE':
        return this.translate.instant(
          'adminTraffic.devices.mobile'
        );
      case 'TABLET':
        return this.translate.instant(
          'adminTraffic.devices.tablet'
        );
      case 'BOT':
        return this.translate.instant('adminTraffic.devices.bot');
      case 'OTHER':
        return this.translate.instant(
          'adminTraffic.devices.other'
        );
      default:
        return this.translate.instant(
          'adminTraffic.devices.unknown'
        );
    }
  }

  deviceIcon(type: DeviceType | null): string {
    switch (type) {
      case 'MOBILE':
        return 'pi pi-mobile';
      case 'TABLET':
        return 'pi pi-tablet';
      case 'DESKTOP':
        return 'pi pi-desktop';
      case 'BOT':
        return 'pi pi-android';
      default:
        return 'pi pi-question-circle';
    }
  }

  deviceName(
    brand: string | null,
    model: string | null,
    type: DeviceType | null
  ): string {
    const label = [brand, model].filter(Boolean).join(' ');

    return label || this.deviceLabel(type);
  }

  clientDevice(info: ClientInfo | null): string {
    return this.deviceName(
      info?.deviceBrand ?? null,
      info?.deviceModel ?? null,
      info?.deviceType ?? null
    );
  }

  clientDeviceIcon(info: ClientInfo | null): string {
    return this.deviceIcon(info?.deviceType ?? null);
  }

  osLabel(os: string | null, version: string | null): string {
    return [os, version].filter(Boolean).join(' ') || '—';
  }

  clientOs(info: ClientInfo | null): string {
    return this.osLabel(
      info?.os ?? null,
      info?.osVersion ?? null
    );
  }

  browserLabel(
    browser: string | null,
    version: string | null
  ): string {
    return [browser, version].filter(Boolean).join(' ') || '—';
  }

  clientBrowser(info: ClientInfo | null): string {
    return this.browserLabel(
      info?.browser ?? null,
      info?.browserVersion ?? null
    );
  }

  visitorActivity(visitor: VisitorSummary): string {
    return this.translate.instant(
      'adminTraffic.visitors.activitySummary',
      {
        sessions: visitor.sessionCount,
        pages: visitor.pageViewCount,
        downloads: visitor.downloadCount
      }
    );
  }

  private countryFlag(code: string | null): string {
    if (!code || code.length !== 2) {
      return '';
    }

    const upper = code.toUpperCase();

    if (!/^[A-Z]{2}$/.test(upper)) {
      return '';
    }

    const base = 0x1f1e6;

    return upper
      .split('')
      .map(letter =>
        String.fromCodePoint(
          base + letter.charCodeAt(0) - 65
        )
      )
      .join('');
  }

  private dayLabel(value: string): string {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    return new Intl.DateTimeFormat(this.language.current(), {
      month: 'short',
      day: 'numeric'
    }).format(date);
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as { message?: string } | null;

      if (
        body &&
        typeof body.message === 'string' &&
        body.message.trim()
      ) {
        return body.message;
      }
    }

    return this.translate.instant('adminTraffic.error');
  }
}
