import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AdminRole } from '../auth/auth.models';

const API_URL = environment.apiUrl;

export type MediaPlacement = 'hero' | 'gallery' | 'facilities' | 'staff' | 'general';
export type ResearchStatus = 'planned' | 'ongoing' | 'completed' | 'suspended';

export interface Department {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
  display_order: number;
}

export interface StaffMember {
  id: number;
  department_id: number | null;
  department_name: string | null;
  first_name: string;
  last_name: string;
  position: string | null;
  email: string | null;
  phone: string | null;
  biography: string | null;
  photo_url: string | null;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface SaveStaffPayload {
  firstName: string;
  lastName: string;
  departmentId?: number | null;
  position?: string | null;
  email?: string | null;
  phone?: string | null;
  biography?: string | null;
  photoUrl?: string | null;
  photoDataUrl?: string;
  photoFileName?: string;
  clearPhoto?: boolean;
  isPublished?: boolean;
  displayOrder?: number;
}

export interface MediaAsset {
  id: number;
  file_name: string;
  storage_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  alt_text: string | null;
  title: string | null;
  caption: string | null;
  placement: MediaPlacement;
  display_order: number;
  is_published: boolean;
  uploaded_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface SaveMediaPayload {
  title?: string | null;
  caption?: string | null;
  altText?: string | null;
  placement?: MediaPlacement;
  displayOrder?: number;
  isPublished?: boolean;
  imageDataUrl?: string;
  fileName?: string;
  imageUrl?: string | null;
}

export interface ResearchProject {
  id: number;
  title: string;
  slug: string;
  summary: string | null;
  description: string | null;
  lead_staff_id: number | null;
  lead_staff_name: string | null;
  lead_staff_position: string | null;
  status: ResearchStatus;
  funding_source: string | null;
  start_date: string | null;
  end_date: string | null;
  cover_image_url: string | null;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface SaveResearchPayload {
  title: string;
  slug?: string | null;
  summary?: string | null;
  description?: string | null;
  leadStaffId?: number | null;
  status?: ResearchStatus;
  fundingSource?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  coverImageUrl?: string | null;
  coverImageDataUrl?: string;
  coverImageFileName?: string;
  clearCoverImage?: boolean;
  isPublished?: boolean;
  displayOrder?: number;
}

export interface Publication {
  id: number;
  title: string;
  authors: string | null;
  publication_type: string | null;
  journal_or_publisher: string | null;
  doi: string | null;
  external_url: string | null;
  abstract: string | null;
  publication_date: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface SavePublicationPayload {
  title: string;
  authors?: string | null;
  publicationType?: string | null;
  journalOrPublisher?: string | null;
  doi?: string | null;
  externalUrl?: string | null;
  abstract?: string | null;
  publicationDate?: string | null;
  isPublished?: boolean;
}

export interface NewsArticle {
  id: number;
  title: string;
  summary: string | null;
  body: string | null;
  image_url: string | null;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SaveNewsPayload {
  title: string;
  summary?: string | null;
  body?: string | null;
  imageUrl?: string | null;
  imageDataUrl?: string;
  imageFileName?: string;
  isPublished?: boolean;
  publishedAt?: string | null;
}

export interface CentreEvent {
  id: number;
  title: string;
  description: string | null;
  event_type: string | null;
  location: string | null;
  start_date: string | null;
  end_date: string | null;
  image_url: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface SaveEventPayload {
  title: string;
  description?: string | null;
  eventType?: string | null;
  location?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  imageUrl?: string | null;
  imageDataUrl?: string;
  imageFileName?: string;
  isPublished?: boolean;
}

export interface Facility {
  id: number;
  name: string;
  description: string | null;
  location: string | null;
  image_url: string | null;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface SaveFacilityPayload {
  name: string;
  description?: string | null;
  location?: string | null;
  imageUrl?: string | null;
  imageDataUrl?: string;
  imageFileName?: string;
  isAvailable?: boolean;
}

export interface DashboardOverviewStats {
  staffTotal: number;
  staffPublished: number;
  mediaTotal: number;
  heroPublished: number;
  galleryPublished: number;
  researchTotal: number;
  researchPublished: number;
  publicationsTotal: number;
  publicationsPublished: number;
  administratorsTotal?: number;
  activeAdministrators?: number;
  auditLogsTotal?: number;
}

export interface DashboardOverviewResponse {
  success: boolean;
  role: AdminRole;
  isSuperAdmin: boolean;
  stats: DashboardOverviewStats;
}

export interface ManagedAdministrator {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  role: AdminRole;
  is_active: boolean;
  must_change_password: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at?: string;
}

export interface AuditLogEntry {
  id: number;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
}

export interface AuditLogsQuery {
  page?: number;
  limit?: number;
  action?: string;
  entityType?: string;
  search?: string;
  fromDate?: string;
  toDate?: string;
}

export interface AuditLogsResponse {
  success: boolean;
  logs: AuditLogEntry[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  facets: {
    actions: string[];
    entityTypes: string[];
  };
}

export interface PublicHomeResponse {
  success: boolean;
  heroSlides: MediaAsset[];
  galleryImages: MediaAsset[];
  facilityImages: MediaAsset[];
  staff: StaffMember[];
  researchProjects: ResearchProject[];
  publications: Publication[];
  news?: NewsArticle[];
  events?: CentreEvent[];
  facilities?: Facility[];
}

@Injectable({ providedIn: 'root' })
export class CmsService {
  private readonly http = inject(HttpClient);

  getPublicHome(): Promise<PublicHomeResponse> {
    return firstValueFrom(
      this.http.get<PublicHomeResponse>(`${API_URL}/public/home`),
    );
  }

  getPublicNews(): Promise<NewsArticle[]> {
    return firstValueFrom(
      this.http
        .get<{ success: boolean; news: NewsArticle[] }>(`${API_URL}/public/news`)
        .pipe(map((res) => res.news)),
    );
  }

  getPublicEvents(): Promise<CentreEvent[]> {
    return firstValueFrom(
      this.http
        .get<{ success: boolean; events: CentreEvent[] }>(`${API_URL}/public/events`)
        .pipe(map((res) => res.events)),
    );
  }

  getPublicFacilities(): Promise<Facility[]> {
    return firstValueFrom(
      this.http
        .get<{ success: boolean; facilities: Facility[] }>(`${API_URL}/public/facilities`)
        .pipe(map((res) => res.facilities)),
    );
  }

  getDashboardOverview(): Promise<DashboardOverviewResponse> {
    return firstValueFrom(
      this.http.get<DashboardOverviewResponse>(`${API_URL}/dashboard/overview`, {
        withCredentials: true,
      }),
    );
  }

  async listDepartments(): Promise<Department[]> {
    const res = await firstValueFrom(
      this.http.get<{ success: boolean; departments: Department[] }>(
        `${API_URL}/staff/departments`,
        { withCredentials: true },
      ),
    );
    return res.departments;
  }

  async createDepartment(name: string, description?: string): Promise<Department> {
    const res = await firstValueFrom(
      this.http.post<{ success: boolean; department: Department }>(
        `${API_URL}/staff/departments`,
        { name, description },
        { withCredentials: true },
      ),
    );
    return res.department;
  }

  async listStaff(): Promise<StaffMember[]> {
    const res = await firstValueFrom(
      this.http.get<{ success: boolean; staff: StaffMember[] }>(
        `${API_URL}/staff`,
        { withCredentials: true },
      ),
    );
    return res.staff;
  }

  async createStaff(payload: SaveStaffPayload): Promise<StaffMember> {
    const res = await firstValueFrom(
      this.http.post<{ success: boolean; staff: StaffMember }>(
        `${API_URL}/staff`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.staff;
  }

  async updateStaff(id: number, payload: Partial<SaveStaffPayload>): Promise<StaffMember> {
    const res = await firstValueFrom(
      this.http.patch<{ success: boolean; staff: StaffMember }>(
        `${API_URL}/staff/${id}`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.staff;
  }

  async deleteStaff(id: number): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${API_URL}/staff/${id}`, { withCredentials: true }),
    );
  }

  async listMedia(placement?: MediaPlacement): Promise<MediaAsset[]> {
    const query = placement ? `?placement=${encodeURIComponent(placement)}` : '';
    const res = await firstValueFrom(
      this.http.get<{ success: boolean; media: MediaAsset[] }>(
        `${API_URL}/media${query}`,
        { withCredentials: true },
      ),
    );
    return res.media;
  }

  async createMedia(payload: SaveMediaPayload): Promise<MediaAsset> {
    const res = await firstValueFrom(
      this.http.post<{ success: boolean; media: MediaAsset }>(
        `${API_URL}/media`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.media;
  }

  async updateMedia(id: number, payload: SaveMediaPayload): Promise<MediaAsset> {
    const res = await firstValueFrom(
      this.http.patch<{ success: boolean; media: MediaAsset }>(
        `${API_URL}/media/${id}`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.media;
  }

  async deleteMedia(id: number): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${API_URL}/media/${id}`, { withCredentials: true }),
    );
  }

  async listResearchProjects(): Promise<ResearchProject[]> {
    const res = await firstValueFrom(
      this.http.get<{ success: boolean; projects: ResearchProject[] }>(
        `${API_URL}/research`,
        { withCredentials: true },
      ),
    );
    return res.projects;
  }

  async createResearchProject(payload: SaveResearchPayload): Promise<ResearchProject> {
    const res = await firstValueFrom(
      this.http.post<{ success: boolean; project: ResearchProject }>(
        `${API_URL}/research`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.project;
  }

  async updateResearchProject(
    id: number,
    payload: Partial<SaveResearchPayload>,
  ): Promise<ResearchProject> {
    const res = await firstValueFrom(
      this.http.patch<{ success: boolean; project: ResearchProject }>(
        `${API_URL}/research/${id}`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.project;
  }

  async deleteResearchProject(id: number): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${API_URL}/research/${id}`, { withCredentials: true }),
    );
  }

  async listPublications(): Promise<Publication[]> {
    const res = await firstValueFrom(
      this.http.get<{ success: boolean; publications: Publication[] }>(
        `${API_URL}/publications`,
        { withCredentials: true },
      ),
    );
    return res.publications;
  }

  async createPublication(payload: SavePublicationPayload): Promise<Publication> {
    const res = await firstValueFrom(
      this.http.post<{ success: boolean; publication: Publication }>(
        `${API_URL}/publications`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.publication;
  }

  async updatePublication(
    id: number,
    payload: Partial<SavePublicationPayload>,
  ): Promise<Publication> {
    const res = await firstValueFrom(
      this.http.patch<{ success: boolean; publication: Publication }>(
        `${API_URL}/publications/${id}`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.publication;
  }

  async deletePublication(id: number): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${API_URL}/publications/${id}`, { withCredentials: true }),
    );
  }

  async listNews(): Promise<NewsArticle[]> {
    const res = await firstValueFrom(
      this.http.get<{ success: boolean; news: NewsArticle[] }>(
        `${API_URL}/news`,
        { withCredentials: true },
      ),
    );
    return res.news;
  }

  async createNews(payload: SaveNewsPayload): Promise<NewsArticle> {
    const res = await firstValueFrom(
      this.http.post<{ success: boolean; news: NewsArticle }>(
        `${API_URL}/news`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.news;
  }

  async updateNews(
    id: number,
    payload: Partial<SaveNewsPayload>,
  ): Promise<NewsArticle> {
    const res = await firstValueFrom(
      this.http.patch<{ success: boolean; news: NewsArticle }>(
        `${API_URL}/news/${id}`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.news;
  }

  async deleteNews(id: number): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${API_URL}/news/${id}`, { withCredentials: true }),
    );
  }

  async listEvents(): Promise<CentreEvent[]> {
    const res = await firstValueFrom(
      this.http.get<{ success: boolean; events: CentreEvent[] }>(
        `${API_URL}/events`,
        { withCredentials: true },
      ),
    );
    return res.events;
  }

  async createEvent(payload: SaveEventPayload): Promise<CentreEvent> {
    const res = await firstValueFrom(
      this.http.post<{ success: boolean; event: CentreEvent }>(
        `${API_URL}/events`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.event;
  }

  async updateEvent(
    id: number,
    payload: Partial<SaveEventPayload>,
  ): Promise<CentreEvent> {
    const res = await firstValueFrom(
      this.http.patch<{ success: boolean; event: CentreEvent }>(
        `${API_URL}/events/${id}`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.event;
  }

  async deleteEvent(id: number): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${API_URL}/events/${id}`, { withCredentials: true }),
    );
  }

  async listFacilities(): Promise<Facility[]> {
    const res = await firstValueFrom(
      this.http.get<{ success: boolean; facilities: Facility[] }>(
        `${API_URL}/facilities`,
        { withCredentials: true },
      ),
    );
    return res.facilities;
  }

  async createFacility(payload: SaveFacilityPayload): Promise<Facility> {
    const res = await firstValueFrom(
      this.http.post<{ success: boolean; facility: Facility }>(
        `${API_URL}/facilities`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.facility;
  }

  async updateFacility(
    id: number,
    payload: Partial<SaveFacilityPayload>,
  ): Promise<Facility> {
    const res = await firstValueFrom(
      this.http.patch<{ success: boolean; facility: Facility }>(
        `${API_URL}/facilities/${id}`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.facility;
  }

  async deleteFacility(id: number): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${API_URL}/facilities/${id}`, { withCredentials: true }),
    );
  }

  async listAdministrators(): Promise<ManagedAdministrator[]> {
    const res = await firstValueFrom(
      this.http.get<{ success: boolean; administrators: ManagedAdministrator[] }>(
        `${API_URL}/admin-users`,
        { withCredentials: true },
      ),
    );
    return res.administrators;
  }

  async createAdministrator(payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }): Promise<ManagedAdministrator> {
    const res = await firstValueFrom(
      this.http.post<{ success: boolean; administrator: ManagedAdministrator }>(
        `${API_URL}/admin-users`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.administrator;
  }

  async updateAdministrator(
    id: number,
    payload: { firstName?: string; lastName?: string; email?: string; isActive?: boolean },
  ): Promise<ManagedAdministrator> {
    const res = await firstValueFrom(
      this.http.patch<{ success: boolean; administrator: ManagedAdministrator }>(
        `${API_URL}/admin-users/${id}`,
        payload,
        { withCredentials: true },
      ),
    );
    return res.administrator;
  }

  async resetAdministratorPassword(id: number, password: string): Promise<void> {
    await firstValueFrom(
      this.http.post(
        `${API_URL}/admin-users/${id}/reset-password`,
        { password },
        { withCredentials: true },
      ),
    );
  }

  listAuditLogs(query: AuditLogsQuery = {}): Promise<AuditLogsResponse> {
    let params = new HttpParams();
    if (query.page) params = params.set('page', String(query.page));
    if (query.limit) params = params.set('limit', String(query.limit));
    if (query.action) params = params.set('action', query.action);
    if (query.entityType) params = params.set('entityType', query.entityType);
    if (query.search) params = params.set('search', query.search);
    if (query.fromDate) params = params.set('fromDate', query.fromDate);
    if (query.toDate) params = params.set('toDate', query.toDate);

    return firstValueFrom(
      this.http.get<AuditLogsResponse>(`${API_URL}/admin-users/audit-logs`, {
        params,
        withCredentials: true,
      }),
    );
  }
}
