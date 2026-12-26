import {
  User,
  Organization,
  Project,
  Pledge,
  Milestone,
  ImpactReport,
  DocumentRecord,
  Category,
  AdminStats,
  PaymentTransaction,
  PaymentReceipt,
  PaymentMethodType,
  PaymentFrequency,
  PublicStats
} from './types';

const TOKEN_KEY = 'csr_connect_token';

export const authStorage = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  setToken: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clearToken: () => localStorage.removeItem(TOKEN_KEY)
};

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = authStorage.getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>)
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(endpoint, {
    ...options,
    headers
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Network request failed');
  }

  return data;
}

export const api = {
  // Auth
  auth: {
    getDemoAccounts: () => request<{ success: boolean; accounts: any[] }>('/api/auth/demo-accounts'),
    login: (credentials: { email: string; password?: string }) => 
      request<{ success: boolean; token: string; user: User; organization?: Organization }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials)
      }),
    signup: (formData: any) =>
      request<{ success: boolean; token: string; user: User; organization?: Organization }>('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify(formData)
      }),
    me: () => request<{ success: boolean; user: User; organization?: Organization }>('/api/auth/me')
  },

  // Organizations
  organizations: {
    list: (params?: { type?: string; verificationStatus?: string; state?: string }) => {
      const query = new URLSearchParams(params as any).toString();
      return request<{ success: boolean; organizations: Organization[] }>(`/api/organizations?${query}`);
    },
    get: (id: string) => 
      request<{ success: boolean; organization: Organization; documents: DocumentRecord[]; projects: any[] }>(`/api/organizations/${id}`),
    update: (id: string, data: Partial<Organization>) =>
      request<{ success: boolean; organization: Organization }>(`/api/organizations/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      }),
    uploadDocument: (id: string, doc: { documentType: string; fileName: string; fileUrl: string; fileSizeBytes?: number }) =>
      request<{ success: boolean; document: DocumentRecord }>(`/api/organizations/${id}/documents`, {
        method: 'POST',
        body: JSON.stringify(doc)
      })
  },

  // Projects
  projects: {
    getCategories: () => request<{ success: boolean; categories: Category[] }>('/api/projects/categories'),
    getStats: () => request<{ success: boolean; stats: PublicStats }>('/api/projects/stats'),
    list: (filters: {
      categoryId?: string;
      state?: string;
      budgetMin?: number;
      budgetMax?: number;
      status?: string;
      search?: string;
      ngoId?: string;
      isFeatured?: boolean;
    } = {}) => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          params.append(k, String(v));
        }
      });
      return request<{ success: boolean; count: number; projects: Project[] }>(`/api/projects?${params.toString()}`);
    },
    get: (id: string) =>
      request<{
        success: boolean;
        project: Project;
        ngo: Organization;
        milestones: Milestone[];
        impactReports: ImpactReport[];
        pledges: any[];
        documents: DocumentRecord[];
      }>(`/api/projects/${id}`),
    create: (data: Partial<Project>) =>
      request<{ success: boolean; message: string; project: Project }>('/api/projects', {
        method: 'POST',
        body: JSON.stringify(data)
      }),
    update: (id: string, data: Partial<Project>) =>
      request<{ success: boolean; message: string; project: Project }>(`/api/projects/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      }),
    delete: (id: string) =>
      request<{ success: boolean; message: string }>(`/api/projects/${id}`, {
        method: 'DELETE'
      })
  },

  // Pledges
  pledges: {
    list: () => request<{ success: boolean; count: number; pledges: Pledge[] }>('/api/pledges'),
    create: (data: { projectId: string; amount: number; corporateNotes?: string; csrCycle?: string }) =>
      request<{ success: boolean; message: string; pledge: Pledge }>('/api/pledges', {
        method: 'POST',
        body: JSON.stringify(data)
      }),
    updateStatus: (id: string, status: string, ngoNotes?: string) =>
      request<{ success: boolean; message: string; pledge: Pledge; projectRaisedAmount?: number }>(`/api/pledges/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, ngoNotes })
      })
  },

  // Milestones
  milestones: {
    create: (data: {
      projectId: string;
      title: string;
      description?: string;
      targetDate: string;
      weightPercentage: number;
      fundsAllocated?: number;
      proofDescription?: string;
    }) =>
      request<{ success: boolean; message: string; milestone: Milestone }>('/api/milestones', {
        method: 'POST',
        body: JSON.stringify(data)
      }),
    update: (id: string, data: Partial<Milestone>) =>
      request<{ success: boolean; message: string; milestone: Milestone }>(`/api/milestones/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data)
      })
  },

  // Impact Reports
  impactReports: {
    create: (data: {
      projectId: string;
      title: string;
      reportingPeriod: string;
      beneficiariesReached: number;
      fundsUtilized: number;
      narrativeSummary: string;
      metricsData?: Record<string, any>;
      mediaUrls?: string[];
    }) =>
      request<{ success: boolean; message: string; impactReport: ImpactReport }>('/api/impact-reports', {
        method: 'POST',
        body: JSON.stringify(data)
      }),
    verify: (id: string) =>
      request<{ success: boolean; message: string; impactReport: ImpactReport }>(`/api/impact-reports/${id}/verify`, {
        method: 'PATCH'
      })
  },

  // Admin
  admin: {
    getStats: () => request<{ success: boolean; stats: AdminStats }>('/api/admin/stats'),
    getPendingNgos: () => request<{ success: boolean; count: number; ngos: any[] }>('/api/admin/pending-ngos'),
    getPendingCorporates: () => request<{ success: boolean; count: number; corporates: any[] }>('/api/admin/pending-corporates'),
    getPendingHeadApproval: () => request<{ success: boolean; count: number; organizations: any[] }>('/api/admin/pending-head-approval'),
    getAllOrganizations: () => request<{ success: boolean; count: number; organizations: any[] }>('/api/admin/all-organizations'),
    verifyNgo: (id: string, action: 'approve' | 'reject', reason?: string, notes?: string) =>
      request<{ success: boolean; message: string; ngo: Organization }>(`/api/admin/verify-ngo/${id}`, {
        method: 'POST',
        body: JSON.stringify({ action, reason, notes })
      }),
    verifyCorporate: (id: string, action: 'approve' | 'reject', reason?: string, notes?: string) =>
      request<{ success: boolean; message: string; corporate: Organization }>(`/api/admin/verify-corporate/${id}`, {
        method: 'POST',
        body: JSON.stringify({ action, reason, notes })
      }),
    finalAccept: (id: string, action: 'accept' | 'reject', notes?: string, reason?: string) =>
      request<{ success: boolean; message: string; organization: Organization }>(`/api/admin/final-accept/${id}`, {
        method: 'POST',
        body: JSON.stringify({ action, notes, reason })
      }),
    getProjects: () => request<{ success: boolean; projects: any[] }>('/api/admin/projects'),
    moderateProject: (id: string, data: { status?: string; isFeatured?: boolean }) =>
      request<{ success: boolean; message: string; project: Project }>(`/api/admin/projects/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify(data)
      }),
    getUsers: () =>
      request<{ success: boolean; users: Array<User & { organizationName?: string; orgVerificationStatus?: string; defaultPassword?: string; isActive: boolean; createdAt: string }> }>('/api/admin/users'),
    createUser: (data: { email: string; password: string; fullName: string; role: string; adminSubRole?: string; designation?: string; phone?: string; organizationName?: string; organizationState?: string }) =>
      request<{ success: boolean; message: string; user: User }>('/api/admin/create-user', {
        method: 'POST',
        body: JSON.stringify(data)
      }),
    resetPassword: (userId: string, newPassword: string) =>
      request<{ success: boolean; message: string; user: { id: string; email: string; defaultPassword?: string } }>('/api/admin/reset-password', {
        method: 'POST',
        body: JSON.stringify({ userId, newPassword })
      })
  },

  // Schema
  getSchemaSql: async (): Promise<string> => {
    const res = await fetch('/api/schema.sql');
    return res.text();
  },

  // Payments & Checkout
  payments: {
    checkout: (data: {
      projectId: string;
      amount: number;
      paymentMethod: PaymentMethodType;
      paymentDetails?: Record<string, any>;
      donorName?: string;
      donorEmail?: string;
      donorPan?: string;
      donorGstin?: string;
      donorType?: 'corporate' | 'individual';
      pledgeId?: string;
      corporateNotes?: string;
      csrCycle?: string;
      trancheLabel?: string;
      frequency?: PaymentFrequency;
    }) =>
      request<{
        success: boolean;
        message: string;
        transaction: PaymentTransaction;
        receipt: PaymentReceipt;
        project: { id: string; raisedAmount: number; targetBudget: number; status: string };
      }>('/api/payments/checkout', {
        method: 'POST',
        body: JSON.stringify(data)
      }),
    getReceipt: (id: string) =>
      request<{ success: boolean; receipt: PaymentReceipt }>(`/api/payments/receipt/${id}`),
    getHistory: () =>
      request<{ success: boolean; count: number; transactions: PaymentTransaction[] }>('/api/payments/history')
  }
};
