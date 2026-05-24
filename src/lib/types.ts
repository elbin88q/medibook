export type UserRole = "patient" | "doctor" | "admin";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  initials: string;
  phone?: string;
  avatar?: string;
  status?: string;
  profile?: Record<string, unknown>;
  doctor?: Record<string, unknown>;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user: AuthUser;
}

export interface PaginatedDoctors {
  data: DoctorListItem[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export interface DoctorListItem {
  id: number;
  name: string;
  specialty: string;
  rating: number;
  reviews: number;
  location: string;
  bulkBilling: boolean;
  telehealth: boolean;
  female: boolean;
  availableToday: boolean;
  initials: string;
  languages: string[];
  nextAvailable: string;
  fee: string;
  consultTypes: string[];
}
