import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import { buildHttpParams } from '../http/query-params';

import { MessageResponse } from '../models/common.model';
import { PageResponse } from '../models/page-response.model';

import {
  CvDownload,
  TrafficFilterOptions,
  TrafficStats,
  TrafficTableQuery,
  VisitorDetail,
  VisitorSession,
  VisitorSummary
} from '../models/traffic.model';

@Injectable({
  providedIn: 'root'
})
export class TrafficService {
  private readonly http = inject(HttpClient);

  private readonly url =
    `${environment.apiUrl}/admin/traffic`;

  getStats(from?: string, to?: string): Observable<TrafficStats> {
    return this.http.get<TrafficStats>(`${this.url}/stats`, {
      params: buildHttpParams({ from, to })
    });
  }

  getFilterOptions(): Observable<TrafficFilterOptions> {
    return this.http.get<TrafficFilterOptions>(
      `${this.url}/filters`
    );
  }

  getVisitors(
    query: TrafficTableQuery
  ): Observable<PageResponse<VisitorSummary>> {
    return this.http.get<PageResponse<VisitorSummary>>(
      `${this.url}/visitors`,
      {
        params: buildHttpParams(query)
      }
    );
  }

  getVisits(
    query: TrafficTableQuery
  ): Observable<PageResponse<VisitorSession>> {
    return this.http.get<PageResponse<VisitorSession>>(
      `${this.url}/visits`,
      {
        params: buildHttpParams(query)
      }
    );
  }

  getDownloads(
    query: TrafficTableQuery
  ): Observable<PageResponse<CvDownload>> {
    return this.http.get<PageResponse<CvDownload>>(
      `${this.url}/downloads`,
      {
        params: buildHttpParams(query)
      }
    );
  }

  getVisitorDetail(id: string): Observable<VisitorDetail> {
    return this.http.get<VisitorDetail>(
      `${this.url}/visitors/${id}`
    );
  }

  deleteVisitor(id: string): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(
      `${this.url}/visitors/${id}`
    );
  }
}
