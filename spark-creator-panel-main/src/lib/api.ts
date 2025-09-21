const API_BASE_URL = 'http://localhost:8000/api';

// API endpoints
export const API_ENDPOINTS = {
  // Authentication
  REGISTER: `${API_BASE_URL}/auth/register/`,
  LOGIN: `${API_BASE_URL}/auth/login/`,
  REFRESH: `${API_BASE_URL}/auth/refresh/`,
  
  // Users
  USERS: `${API_BASE_URL}/users/`,
  PROFILE: `${API_BASE_URL}/users/profile/`,
  UPDATE_PROFILE: `${API_BASE_URL}/users/update_profile/`,
  
  // Projects
  PROJECTS: `${API_BASE_URL}/projects/`,
  PROJECT_STATUS: (id: string) => `${API_BASE_URL}/projects/${id}/update_status/`,
  PROJECT_MESSAGES: (id: string) => `${API_BASE_URL}/projects/${id}/add_message/`,
  PROJECT_MESSAGES_LIST: (id: string) => `${API_BASE_URL}/projects/${id}/messages/`,
  
  // Service Packages
  SERVICE_PACKAGES: `${API_BASE_URL}/service-packages/`,
  
  // Plans
  PLANS: `${API_BASE_URL}/plans/`,
  
  // Files
  PROJECT_FILES: `${API_BASE_URL}/project-files/`,
  FILE_UPLOAD: `${API_BASE_URL}/file-upload/upload/`,
  
  // Dashboard
  DASHBOARD_STATS: `${API_BASE_URL}/dashboard/stats/`,
  DASHBOARD_CALENDAR: `${API_BASE_URL}/dashboard/calendar/`,
};

// API response types
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

// Auth types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  password: string;
  password_confirm: string;
  business_name?: string;
  phone?: string;
  role: 'client' | 'creative' | 'admin';
}

export interface AuthResponse {
  user: User;
  tokens: {
    access: string;
    refresh: string;
  };
}

// User types
export interface User {
  id: string;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: 'client' | 'creative' | 'admin';
  role_display: string;
  business_name?: string;
  phone?: string;
  avatar?: string;
  bio?: string;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

// Project types
export interface Project {
  id: string;
  title: string;
  client: User;
  assigned_creative?: User;
  project_type: 'brand-management' | 'video-production' | 'creative-ideas' | 'full-campaign';
  project_type_display: string;
  status: 'draft' | 'submitted' | 'in-progress' | 'reviewing' | 'revision' | 'delivered' | 'archived';
  status_display: string;
  timeline_days: number;
  deadline: string;
  progress: number;
  description: string;
  target_audience?: string;
  brand_guidelines: boolean;
  social_media_assets: boolean;
  video_content: boolean;
  print_materials: boolean;
  additional_services: string[];
  inspiration?: string;
  technical_requirements?: string;
  service_package?: string;
  created_at: string;
  updated_at: string;
  files: ProjectFile[];
  messages: ProjectMessage[];
  days_remaining: number;
  is_overdue: boolean;
}

// Project file types
export interface ProjectFile {
  id: string;
  project: string;
  file: string;
  filename: string;
  file_type: 'brief' | 'reference' | 'inspiration' | 'draft' | 'deliverable' | 'feedback';
  uploaded_by: User;
  description?: string;
  file_size: number;
  mime_type: string;
  is_approved: boolean;
  created_at: string;
  file_url?: string;
}

// Project message types
export interface ProjectMessage {
  id: string;
  project: string;
  sender: User;
  message: string;
  is_system_message: boolean;
  read_by: User[];
  created_at: string;
  updated_at: string;
}

// Service package types
export interface ServicePackage {
  id: string;
  name: 'basic' | 'pro' | 'enterprise' | 'custom';
  name_display: string;
  description: string;
  features: string[];
  delivery_time_days: number;
  revision_rounds: number;
  is_active: boolean;
  created_at: string;
}

// Dashboard stats types
export interface DashboardStats {
  total_projects: number;
  active_projects: number;
  completed_projects: number;
  overdue_projects: number;
  recent_projects: Project[];
  upcoming_deadlines: Project[];
}

// API service class
class ApiService {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  constructor() {
    // Load tokens from localStorage on initialization
    this.accessToken = localStorage.getItem('accessToken');
    this.refreshToken = localStorage.getItem('refreshToken');
  }

  // Set tokens
  setTokens(access: string, refresh: string) {
    this.accessToken = access;
    this.refreshToken = refresh;
    localStorage.setItem('accessToken', access);
    localStorage.setItem('refreshToken', refresh);
  }

  // Clear tokens
  clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }

  // Get auth headers
  private getAuthHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    
    if (this.accessToken) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }
    
    return headers;
  }

  // Make API request
  private async makeRequest<T>(
    url: string, 
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const headers = {
        ...this.getAuthHeaders(),
        ...options.headers,
      };
      console.log('Making API request:', { url, headers: { ...headers, Authorization: (headers as any).Authorization ? 'Bearer [REDACTED]' : 'None' } });
      
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (response.status === 401 && this.refreshToken) {
        console.log('Got 401, attempting to refresh token...');
        // Try to refresh token
        const refreshResponse = await this.refreshAccessToken();
        if (refreshResponse) {
          console.log('Token refreshed successfully, retrying request...');
          // Retry the original request
          const retryResponse = await fetch(url, {
            ...options,
            headers: {
              ...this.getAuthHeaders(),
              ...options.headers,
            },
          });
          
          if (retryResponse.ok) {
            console.log('Retry request successful');
            // Handle DELETE responses that return empty body
            if (retryResponse.status === 204 || options.method === 'DELETE') {
              return { data: {} as T };
            }
            return await retryResponse.json();
          } else {
            console.log('Retry request failed with status:', retryResponse.status);
          }
        } else {
          console.log('Token refresh failed');
        }
      }

      if (!response.ok) {
        console.log('Request failed with status:', response.status);
        const errorData = await response.json().catch(() => ({}));
        console.log('Error data:', errorData);
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      // Handle DELETE responses that return empty body (204 No Content)
      if (response.status === 204 || options.method === 'DELETE') {
        console.log('Request successful, empty response for DELETE');
        return { data: {} as T };
      }

      const responseData = await response.json();
      console.log('Request successful, response:', responseData);
      return { data: responseData };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }

  // Refresh access token
  private async refreshAccessToken(): Promise<boolean> {
    try {
      const response = await fetch(API_ENDPOINTS.REFRESH, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh: this.refreshToken }),
      });

      if (response.ok) {
        const data = await response.json();
        this.accessToken = data.access;
        localStorage.setItem('accessToken', data.access);
        return true;
      }
    } catch (error) {
      console.error('Failed to refresh token:', error);
    }

    // Clear tokens if refresh failed
    this.clearTokens();
    return false;
  }

  // Authentication methods
  async login(credentials: LoginRequest): Promise<ApiResponse<AuthResponse>> {
    const response = await this.makeRequest<AuthResponse>(API_ENDPOINTS.LOGIN, {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    console.log('Raw login response:', response);

    // Handle the case where the API returns the response directly without wrapping in data
    if (response && typeof response === 'object' && 'user' in response && 'tokens' in response) {
      // The response is already in the correct format, wrap it in data
      const wrappedResponse: ApiResponse<AuthResponse> = {
        data: response as AuthResponse
      };
      
      this.setTokens((response as any).tokens.access, (response as any).tokens.refresh);
      return wrappedResponse;
    }

    // Handle the case where the response is already wrapped
    if (response.data) {
      this.setTokens(response.data.tokens.access, response.data.tokens.refresh);
    }

    return response;
  }

  async register(userData: RegisterRequest): Promise<ApiResponse<AuthResponse>> {
    const response = await this.makeRequest<AuthResponse>(API_ENDPOINTS.REGISTER, {
      method: 'POST',
      body: JSON.stringify(userData),
    });

    console.log('Raw register response:', response);

    // Handle the case where the API returns the response directly without wrapping in data
    if (response && typeof response === 'object' && 'user' in response && 'tokens' in response) {
      // The response is already in the correct format, wrap it in data
      const wrappedResponse: ApiResponse<AuthResponse> = {
        data: response as AuthResponse
      };
      
      this.setTokens((response as any).tokens.access, (response as any).tokens.refresh);
      return wrappedResponse;
    }

    // Handle the case where the response is already wrapped
    if (response.data) {
      this.setTokens(response.data.tokens.access, response.data.tokens.refresh);
    }

    return response;
  }

  logout() {
    this.clearTokens();
  }

  // User methods
  async getProfile(): Promise<ApiResponse<User>> {
    return this.makeRequest<User>(API_ENDPOINTS.PROFILE);
  }

  async updateProfile(profileData: Partial<User>): Promise<ApiResponse<User>> {
    return this.makeRequest<User>(API_ENDPOINTS.UPDATE_PROFILE, {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  async getCreatives(): Promise<ApiResponse<User[]>> {
    // Fetch users filtered by role=creative
    return this.makeRequest<User[]>(`${API_ENDPOINTS.USERS}?role=creative`);
  }

  // Project methods
  async getProjects(): Promise<ApiResponse<Project[]>> {
    return this.makeRequest<Project[]>(API_ENDPOINTS.PROJECTS);
  }

  async createProject(projectData: Partial<Project>): Promise<ApiResponse<Project>> {
    return this.makeRequest<Project>(API_ENDPOINTS.PROJECTS, {
      method: 'POST',
      body: JSON.stringify(projectData),
    });
  }

  async updateProject(id: string, projectData: Partial<Project>): Promise<ApiResponse<Project>> {
    return this.makeRequest<Project>(`${API_ENDPOINTS.PROJECTS}${id}/`, {
      method: 'PUT',
      body: JSON.stringify(projectData),
    });
  }

  async getProject(id: string): Promise<ApiResponse<Project>> {
    return this.makeRequest<Project>(`${API_ENDPOINTS.PROJECTS}${id}/`);
  }

  async deleteProject(id: string): Promise<ApiResponse<{}>> {
    return this.makeRequest<{}>(`${API_ENDPOINTS.PROJECTS}${id}/`, {
      method: 'DELETE',
    });
  }

  async updateProjectStatus(id: string, statusData: { status: string; progress?: number; assigned_creative?: string }): Promise<ApiResponse<Project>> {
    return this.makeRequest<Project>(API_ENDPOINTS.PROJECT_STATUS(id), {
      method: 'PUT',
      body: JSON.stringify(statusData),
    });
  }

  async addProjectMessage(id: string, messageData: { message: string }): Promise<ApiResponse<any>> {
    return this.makeRequest<any>(API_ENDPOINTS.PROJECT_MESSAGES(id), {
      method: 'POST',
      body: JSON.stringify(messageData),
    });
  }

  async getProjectMessages(id: string): Promise<ApiResponse<ProjectMessage[]>> {
    return this.makeRequest<ProjectMessage[]>(API_ENDPOINTS.PROJECT_MESSAGES_LIST(id));
  }

  // Service packages
  async getServicePackages(): Promise<ApiResponse<ServicePackage[]>> {
    return this.makeRequest<ServicePackage[]>(API_ENDPOINTS.SERVICE_PACKAGES);
  }

  // Dashboard
  async getDashboardStats(): Promise<ApiResponse<DashboardStats>> {
    return this.makeRequest<DashboardStats>(API_ENDPOINTS.DASHBOARD_STATS);
  }

  // Admin endpoints
  async getAdminOverview(): Promise<ApiResponse<any>> {
    return this.makeRequest<any>(`${API_ENDPOINTS.DASHBOARD_STATS.replace('/stats/', '/admin_overview/')}`);
  }

  async getAllProjects(): Promise<ApiResponse<Project[]>> {
    return this.makeRequest<Project[]>(API_ENDPOINTS.PROJECTS);
  }

  async getAllUsers(): Promise<ApiResponse<User[]>> {
    return this.makeRequest<User[]>(API_ENDPOINTS.USERS);
  }

  // File upload
  async uploadFile(file: File, projectId: string, fileType: string, description?: string): Promise<ApiResponse<ProjectFile>> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('project_id', projectId);
    formData.append('file_type', fileType);
    if (description) {
      formData.append('description', description);
    }

    return this.makeRequest<ProjectFile>(API_ENDPOINTS.FILE_UPLOAD, {
      method: 'POST',
      headers: {}, // Don't set Content-Type for FormData
      body: formData,
    });
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    const hasToken = !!this.accessToken;
    console.log('isAuthenticated check:', { hasToken, token: this.accessToken ? 'present' : 'missing' });
    return hasToken;
  }

  // Get current user token
  getAccessToken(): string | null {
    return this.accessToken;
  }
}

// Export singleton instance
export const apiService = new ApiService();
export default apiService;
