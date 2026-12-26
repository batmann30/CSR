export type UserRole = 'admin' | 'corporate' | 'ngo';
export type AdminSubRole = 'head_admin' | 'ngo_admin' | 'corporate_admin';
export type OrganizationType = 'corporate' | 'ngo';
export type VerificationStatus = 'pending' | 'pending_head_approval' | 'verified' | 'rejected';
export type ProjectStatus = 'draft' | 'pending_approval' | 'active' | 'funded' | 'completed' | 'flagged';
export type PledgeStatus = 'pledged' | 'accepted' | 'rejected' | 'disbursed' | 'completed';
export type MilestoneStatus = 'pending' | 'in_progress' | 'completed' | 'verified';

export type DocumentType = 
  | 'csr_1_certificate' 
  | 'darpan_id_proof' 
  | 'section_80g' 
  | 'section_12a' 
  | 'pan_card' 
  | 'mou_agreement' 
  | 'fund_utilization_receipt' 
  | 'impact_photo' 
  | 'audit_report';

export interface Category {
  id: string;
  scheduleItem: string;
  name: string;
  description: string;
  icon: string;
}

export interface Organization {
  id: string;
  name: string;
  type: OrganizationType;
  registrationNumber?: string;
  darpanId?: string;
  csr1Number?: string;
  cinNumber?: string; // Corporate Identity Number
  rocLocation?: string; // RoC Jurisdiction
  csrCommitteeConstitution?: boolean; // Section 135 Committee
  netWorthCr?: number; // Sec 135 Net worth
  annualTurnoverCr?: number; // Sec 135 Turnover
  panNumber?: string;
  section80gNumber?: string;
  section12aNumber?: string;
  verificationStatus: VerificationStatus;
  rejectionReason?: string;
  
  // Multi-tier regulatory approval tracking
  stage1ApprovedBy?: string;
  stage1ApprovedByName?: string;
  stage1ApprovedAt?: string;
  stage1Notes?: string;
  
  headApprovedBy?: string;
  headApprovedByName?: string;
  headApprovedAt?: string;
  headNotes?: string;
  headApprovalNotes?: string;

  website?: string;
  logoUrl?: string;
  address?: string;
  city?: string;
  state: string;
  pincode?: string;
  contactEmail: string;
  contactPhone?: string;
  annualCsrBudget?: number;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  adminSubRole?: AdminSubRole;
  organizationId?: string;
  designation?: string;
  phone?: string;
  defaultPassword?: string;
}

export interface DemoAccount {
  role: UserRole;
  adminSubRole?: AdminSubRole;
  label: string;
  email: string;
  password: string;
  name: string;
  orgName: string;
  designation?: string;
  badge: string;
  description: string;
}

export interface Project {
  id: string;
  ngoId: string;
  title: string;
  summary: string;
  description: string;
  categoryId: string;
  targetBudget: number;
  raisedAmount: number;
  currency: string;
  state: string;
  district?: string;
  expectedBeneficiaries: number;
  startDate: string;
  endDate: string;
  status: ProjectStatus;
  isFeatured: boolean;
  coverImage?: string;
  createdAt: string;
  updatedAt: string;
  ngoName?: string;
  ngoCity?: string;
  ngoState?: string;
  ngoWebsite?: string;
  ngoDarpanId?: string;
  ngoCsr1Number?: string;
  ngo80gNumber?: string;
  ngoVerificationStatus?: VerificationStatus;
  categoryName?: string;
  scheduleItem?: string;
  categoryIcon?: string;
  fundingProgressPct?: number;
}

export interface Pledge {
  id: string;
  projectId: string;
  corporateId: string;
  pledgedByUserId: string;
  amount: number;
  currency: string;
  status: PledgeStatus;
  corporateNotes?: string;
  ngoNotes?: string;
  csrCycle?: string;
  agreementReference?: string;
  disbursedAt?: string;
  createdAt: string;
  updatedAt: string;
  projectTitle?: string;
  projectCategory?: string;
  projectState?: string;
  corporateName?: string;
  corporateCity?: string;
  ngoName?: string;
  ngoId?: string;
  ngoVerificationStatus?: VerificationStatus;
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  targetDate: string;
  completionDate?: string;
  weightPercentage: number;
  fundsAllocated: number;
  status: MilestoneStatus;
  proofDescription?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ImpactReport {
  id: string;
  projectId: string;
  title: string;
  reportingPeriod: string;
  beneficiariesReached: number;
  fundsUtilized: number;
  narrativeSummary: string;
  metricsData?: Record<string, any>;
  mediaUrls: string[];
  verifiedByAdmin: boolean;
  submittedByUserId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentRecord {
  id: string;
  organizationId?: string;
  projectId?: string;
  milestoneId?: string;
  impactReportId?: string;
  documentType: DocumentType;
  fileName: string;
  fileUrl: string;
  fileSizeBytes?: number;
  verificationStatus: VerificationStatus;
  rejectionReason?: string;
  uploadedByUserId?: string;
  createdAt: string;
}

export interface AdminStats {
  totalPledged: number;
  totalDisbursed: number;
  verifiedNgos: number;
  pendingNgos: number;
  pendingHeadNgos?: number;
  verifiedCorporates?: number;
  pendingCorporates?: number;
  pendingHeadCorporates?: number;
  pendingHeadTotal?: number;
  corporates: number;
  totalProjects: number;
  activeProjects: number;
  flaggedProjects: number;
  totalBeneficiaries: number;
  verifiedBeneficiariesReached: number;
  categoryStats: {
    id: string;
    name: string;
    scheduleItem: string;
    projectCount: number;
    targetBudget: number;
    raised: number;
  }[];
  stateDistribution: Record<string, number>;
}

export type PaymentMethodType = 'upi' | 'card' | 'netbanking' | 'bank_transfer' | 'csr_wallet';
export type PaymentStatusType = 'completed' | 'processing' | 'failed';
export type PaymentFrequency = 'one_time' | 'monthly' | 'quarterly';

export interface PaymentTransaction {
  id: string;
  receiptNumber: string;
  projectId: string;
  projectTitle: string;
  ngoId: string;
  ngoName: string;
  corporateId?: string;
  donorName: string;
  donorEmail: string;
  donorPan?: string;
  donorGstin?: string;
  donorType: 'corporate' | 'individual';
  amount: number;
  currency: string;
  paymentMethod: PaymentMethodType;
  paymentDetails: {
    upiId?: string;
    upiApp?: string;
    cardLast4?: string;
    cardBrand?: string;
    bankName?: string;
    utrNumber?: string;
    corporateNotes?: string;
    csrCycle?: string;
    trancheLabel?: string;
    frequency?: PaymentFrequency;
    authCode?: string;
  };
  section80gExemptionNumber: string;
  darpanId?: string;
  csr1Number?: string;
  status: PaymentStatusType;
  pledgeId?: string;
  createdAt: string;
}

export interface PaymentReceipt {
  receiptNumber: string;
  transactionId: string;
  date: string;
  donorName: string;
  donorEmail?: string;
  donorPan?: string;
  donorGstin?: string;
  donorType: 'corporate' | 'individual';
  corporateName?: string;
  corporateCin?: string;
  amount: number;
  taxBenefit80G: number;
  amountInWords: string;
  projectTitle: string;
  scheduleItem?: string;
  categoryName?: string;
  ngoName: string;
  ngoDarpanId?: string;
  ngoCsr1Number?: string;
  ngoPan?: string;
  section80gNumber: string;
  paymentMethod: PaymentMethodType;
  paymentRef: string;
  trancheLabel?: string;
  frequency?: PaymentFrequency;
  csrCycle?: string;
  authCode: string;
}

export interface PublicStats {
  totalPledged: number;
  totalDisbursed: number;
  verifiedNgos: number;
  verifiedCorporates: number;
  activeProjects: number;
  statesCovered: number;
  beneficiaries: number;
}
