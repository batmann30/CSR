import {
  Category,
  Organization,
  User,
  Project,
  Pledge,
  Milestone,
  ImpactReport,
  DocumentRecord,
  PaymentTransaction
} from './types';
import bcrypt from 'bcryptjs';

export const SCHEDULE_VII_CATEGORIES: Category[] = [
  {
    id: 'hunger-health',
    scheduleItem: 'Item (i)',
    name: 'Eradicating Hunger, Poverty & Healthcare',
    description: 'Promoting preventive healthcare, malnutrition eradication, sanitation, and provision of safe drinking water.',
    icon: 'HeartPulse'
  },
  {
    id: 'education-skills',
    scheduleItem: 'Item (ii)',
    name: 'Promoting Education & Livelihood Skills',
    description: 'Primary/secondary education, special education, employment enhancing vocational skills, and youth employability.',
    icon: 'GraduationCap'
  },
  {
    id: 'gender-equality',
    scheduleItem: 'Item (iii)',
    name: 'Gender Equality & Women Empowerment',
    description: 'Setting up shelters and hostels for women and orphans; day care centres and facilities for senior citizens.',
    icon: 'Users'
  },
  {
    id: 'environmental-sustainability',
    scheduleItem: 'Item (iv)',
    name: 'Environmental Sustainability & Ecology',
    description: 'Conservation of natural resources, soil/water rejuvenation, agroforestry, renewable energy, and animal welfare.',
    icon: 'Leaf'
  },
  {
    id: 'heritage-art',
    scheduleItem: 'Item (v)',
    name: 'Protection of National Heritage & Culture',
    description: 'Restoration of historical sites and traditional arts/handicrafts, promoting cultural artisans and libraries.',
    icon: 'Landmark'
  },
  {
    id: 'armed-forces-veterans',
    scheduleItem: 'Item (vi)',
    name: 'Armed Forces Veterans & War Widows',
    description: 'Measures and rehabilitation for the benefit of armed forces veterans, war widows and their dependants.',
    icon: 'ShieldCheck'
  },
  {
    id: 'rural-sports',
    scheduleItem: 'Item (vii)',
    name: 'Sports Promotion & Athlete Training',
    description: 'Training to promote rural sports, nationally recognized sports, paralympic sports, and Olympic training.',
    icon: 'Trophy'
  },
  {
    id: 'technology-incubators',
    scheduleItem: 'Item (ix)',
    name: 'Technology Incubators & Research Funds',
    description: 'Contributions to academic incubators approved by central govt, DST, ICMR, CSIR, and IIT research labs.',
    icon: 'Cpu'
  },
  {
    id: 'rural-development',
    scheduleItem: 'Item (x)',
    name: 'Rural Development Projects',
    description: 'Holistic rural infrastructure, agricultural water security, community development, and solar electrification.',
    icon: 'Building2'
  },
  {
    id: 'slum-development',
    scheduleItem: 'Item (xi)',
    name: 'Slum Area Development',
    description: 'Urban improvement, housing, sanitation, and livelihood upliftment in notified slum areas.',
    icon: 'Home'
  },
  {
    id: 'disaster-management',
    scheduleItem: 'Item (xii)',
    name: 'Disaster Management & Relief',
    description: 'Preparedness, rapid disaster relief, rehabilitation, and long-term climate reconstruction activities.',
    icon: 'CloudRain'
  }
];

class MemoryStore {
  categories: Category[] = [...SCHEDULE_VII_CATEGORIES];
  organizations: Organization[] = [];
  users: User[] = [];
  projects: Project[] = [];
  pledges: Pledge[] = [];
  milestones: Milestone[] = [];
  impactReports: ImpactReport[] = [];
  documents: DocumentRecord[] = [];
  transactions: PaymentTransaction[] = [];

  constructor() {
    this.seedInitialData();
  }

  recalculateProjectRaised(projectId: string): number {
    const project = this.projects.find((p) => p.id === projectId);
    if (!project) return 0;

    const validPledgesTotal = this.pledges
      .filter((p) => p.projectId === projectId && (p.status === 'accepted' || p.status === 'disbursed' || p.status === 'completed'))
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const directTxnsTotal = this.transactions
      .filter((t) => t.projectId === projectId && t.status === 'completed' && !t.pledgeId)
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    project.raisedAmount = validPledgesTotal + directTxnsTotal;
    if (project.raisedAmount >= project.targetBudget && project.status === 'active') {
      project.status = 'funded';
    }
    project.updatedAt = new Date().toISOString();
    return project.raisedAmount;
  }

  private seedInitialData() {
    const passwordHash = bcrypt.hashSync('password123', 8);

    // 1. Organizations
    const tataCorp: Organization = {
      id: 'org-corp-1',
      name: 'Tata Motors CSR Foundation',
      type: 'corporate',
      registrationNumber: 'L28920MH1945PLC004520',
      panNumber: 'AAACT2020K',
      verificationStatus: 'verified',
      website: 'https://tatamotors.com/sustainability',
      logoUrl: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=200&h=200&fit=crop',
      address: 'Bombay House, 24 Homi Mody Street',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001',
      contactEmail: 'csr@tatamotors.com',
      contactPhone: '+91 22 6665 8282',
      annualCsrBudget: 25000000, // INR 2.5 Crore
      createdAt: '2025-01-10T10:00:00Z',
      updatedAt: '2025-01-10T10:00:00Z'
    };

    const infosysCorp: Organization = {
      id: 'org-corp-2',
      name: 'Infosys Foundation',
      type: 'corporate',
      registrationNumber: 'L85110KA1981PLC013115',
      panNumber: 'AAACI8511E',
      verificationStatus: 'verified',
      website: 'https://infosys.org',
      logoUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=200&h=200&fit=crop',
      address: 'Electronics City, Hosur Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560100',
      contactEmail: 'foundation@infosys.com',
      contactPhone: '+91 80 2852 0261',
      annualCsrBudget: 50000000, // INR 5.0 Crore
      createdAt: '2025-01-12T10:00:00Z',
      updatedAt: '2025-01-12T10:00:00Z'
    };

    const akshayaNgo: Organization = {
      id: 'org-ngo-1',
      name: 'The Akshaya Patra Foundation',
      type: 'ngo',
      registrationNumber: 'BLR-TRUST-2001-9921',
      darpanId: 'KA/2017/0158421',
      csr1Number: 'CSR00001248',
      panNumber: 'AAATA4589L',
      section80gNumber: 'DIT(E)/80G/2021-22/A-412',
      section12aNumber: '12A/2020-21/AAATA4589LE2',
      verificationStatus: 'verified',
      website: 'https://akshayapatra.org',
      logoUrl: 'https://images.unsplash.com/photo-1593113598332-cd288d649433?w=200&h=200&fit=crop',
      address: 'Hare Krishna Hill, West of Chord Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560010',
      contactEmail: 'contact@akshayapatra.org',
      contactPhone: '+91 80 3014 3400',
      createdAt: '2025-01-15T09:00:00Z',
      updatedAt: '2025-01-15T09:00:00Z'
    };

    const prathamNgo: Organization = {
      id: 'org-ngo-2',
      name: 'Pratham Education Foundation',
      type: 'ngo',
      registrationNumber: 'BOM-SOC-1994-4412',
      darpanId: 'MH/2016/0098412',
      csr1Number: 'CSR00003419',
      panNumber: 'AAATP7821B',
      section80gNumber: 'DIT(E)/80G/2020-21/P-902',
      section12aNumber: '12A/2019-20/AAATP7821BE1',
      verificationStatus: 'verified',
      website: 'https://pratham.org',
      logoUrl: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=200&h=200&fit=crop',
      address: 'B-4/58, Safdarjung Enclave',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110029',
      contactEmail: 'programs@pratham.org',
      contactPhone: '+91 11 4165 1638',
      createdAt: '2025-01-18T11:00:00Z',
      updatedAt: '2025-01-18T11:00:00Z'
    };

    const pendingNgo: Organization = {
      id: 'org-ngo-3',
      name: 'Gramin Jal & Urja Suraksha Trust',
      type: 'ngo',
      registrationNumber: 'RAJ-TR-2023-817',
      darpanId: 'RJ/2024/0419201',
      csr1Number: 'CSR00019283',
      panNumber: 'AAATG9912K',
      section80gNumber: 'CIT/80G/2024-25/G-110',
      section12aNumber: '12A/2024-25/AAATG9912KE1',
      verificationStatus: 'pending', // Waiting for Stage 1 NGO Admin approval
      website: 'https://graminjalsuraksha.org',
      logoUrl: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=200&h=200&fit=crop',
      address: 'Near Civil Lines, Tonk Road',
      city: 'Jaipur',
      state: 'Rajasthan',
      pincode: '302006',
      contactEmail: 'director@graminjalsuraksha.org',
      contactPhone: '+91 141 2781 902',
      createdAt: '2025-02-01T14:30:00Z',
      updatedAt: '2025-02-01T14:30:00Z'
    };

    const pendingHeadNgo: Organization = {
      id: 'org-ngo-6',
      name: 'Seva Sankalp Bharat Foundation',
      type: 'ngo',
      registrationNumber: 'DL-SOC-2021-9941',
      darpanId: 'DL/2021/0319482',
      csr1Number: 'CSR00024810',
      panNumber: 'AAATS4419M',
      section80gNumber: 'DIT(E)/80G/2023-24/S-882',
      section12aNumber: '12A/2022-23/AAATS4419ME1',
      verificationStatus: 'pending_head_approval', // Vetted by NGO Admin, awaiting Head Admin final acceptance!
      stage1ApprovedBy: 'usr-admin-2',
      stage1ApprovedByName: 'Pooja Sengupta (NGO Registrar)',
      stage1ApprovedAt: '2025-02-28T11:20:00Z',
      stage1Notes: 'Darpan ID DL/2021/0319482 and Form CSR-1 validated against MCA registry. Section 12A/80G tax orders authenticated. Recommended for Head Admin final acceptance.',
      website: 'https://sevasankalp.org',
      logoUrl: 'https://images.unsplash.com/photo-1531206715517-5c0ba140b2b8?w=200&h=200&fit=crop',
      address: '42 Institutional Area, Lodhi Road',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110003',
      contactEmail: 'contact@sevasankalp.org',
      contactPhone: '+91 11 2465 1920',
      createdAt: '2025-02-15T10:00:00Z',
      updatedAt: '2025-02-28T11:20:00Z'
    };

    const pendingCorp: Organization = {
      id: 'org-corp-5',
      name: 'Bharat Renewables & Green Energy Ltd',
      type: 'corporate',
      registrationNumber: 'L40106DL2018PLC339481',
      cinNumber: 'L40106DL2018PLC339481',
      rocLocation: 'RoC Delhi & Haryana',
      csrCommitteeConstitution: true,
      netWorthCr: 580,
      annualTurnoverCr: 1250,
      panNumber: 'AAACB3394L',
      verificationStatus: 'pending', // Waiting for Stage 1 Corporate Admin approval
      website: 'https://bharatrenewables.com',
      logoUrl: 'https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?w=200&h=200&fit=crop',
      address: 'Plot 18, Okhla Industrial Area, Phase III',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110020',
      contactEmail: 'csr@bharatrenewables.com',
      contactPhone: '+91 11 4988 2200',
      annualCsrBudget: 18000000, // INR 1.8 Crore
      createdAt: '2025-02-20T10:00:00Z',
      updatedAt: '2025-02-20T10:00:00Z'
    };

    const pendingHeadCorp: Organization = {
      id: 'org-corp-6',
      name: 'Apex Telecommunications Infrastructure Ltd',
      type: 'corporate',
      registrationNumber: 'U64200MH2016PTC284910',
      cinNumber: 'U64200MH2016PTC284910',
      rocLocation: 'RoC Mumbai',
      csrCommitteeConstitution: true,
      netWorthCr: 920,
      annualTurnoverCr: 2400,
      panNumber: 'AAACA2849T',
      verificationStatus: 'pending_head_approval', // Vetted by Corporate Admin, awaiting Head Admin final acceptance!
      stage1ApprovedBy: 'usr-admin-3',
      stage1ApprovedByName: 'Harish Vardhan (Corporate Registrar)',
      stage1ApprovedAt: '2025-02-27T16:45:00Z',
      stage1Notes: 'CIN U64200MH2016PTC284910 confirmed with Ministry records. 3-member statutory CSR Committee constituted under Sec 135(2). Recommended for Head Admin final acceptance.',
      website: 'https://apextelecominfra.in',
      logoUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=200&h=200&fit=crop',
      address: 'Bandra-Kurla Complex, Bandra East',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400051',
      contactEmail: 'csr@apextelecominfra.in',
      contactPhone: '+91 22 6120 4400',
      annualCsrBudget: 32000000, // INR 3.2 Crore
      createdAt: '2025-02-18T10:00:00Z',
      updatedAt: '2025-02-27T16:45:00Z'
    };

    const relianceCorp: Organization = {
      id: 'org-corp-3',
      name: 'Reliance CSR Foundation',
      type: 'corporate',
      registrationNumber: 'L17110MH1973PLC019786',
      panNumber: 'AAACR1973P',
      verificationStatus: 'verified',
      website: 'https://reliancefoundation.org',
      logoUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=200&h=200&fit=crop',
      address: 'Maker Chambers IV, Nariman Point',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400021',
      contactEmail: 'csr@reliancefoundation.org',
      contactPhone: '+91 22 3555 5000',
      annualCsrBudget: 100000000, // INR 10.0 Crore
      createdAt: '2025-01-05T10:00:00Z',
      updatedAt: '2025-01-05T10:00:00Z'
    };

    const hdfcCorp: Organization = {
      id: 'org-corp-4',
      name: 'HDFC Bank Parivartan Foundation',
      type: 'corporate',
      registrationNumber: 'L65920MH1994PLC080618',
      panNumber: 'AAACH6592H',
      verificationStatus: 'verified',
      website: 'https://hdfcbank.com/parivartan',
      logoUrl: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=200&h=200&fit=crop',
      address: 'HDFC Bank House, Senapati Bapat Marg, Lower Parel',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400013',
      contactEmail: 'parivartan@hdfcbank.com',
      contactPhone: '+91 22 6652 1000',
      annualCsrBudget: 75000000, // INR 7.5 Crore
      createdAt: '2025-01-08T10:00:00Z',
      updatedAt: '2025-01-08T10:00:00Z'
    };

    const goonjNgo: Organization = {
      id: 'org-ngo-4',
      name: 'Goonj Social Welfare Organization',
      type: 'ngo',
      registrationNumber: 'DL-SOC-1999-5120',
      darpanId: 'DL/2018/0192841',
      csr1Number: 'CSR00005912',
      panNumber: 'AAATG5120K',
      section80gNumber: 'DIT(E)/80G/2021-22/G-441',
      section12aNumber: '12A/2020-21/AAATG5120KE2',
      verificationStatus: 'verified',
      website: 'https://goonj.org',
      logoUrl: 'https://images.unsplash.com/photo-1532629345422-7515f3d16bb4?w=200&h=200&fit=crop',
      address: 'J-93, Sarita Vihar',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110076',
      contactEmail: 'info@goonj.org',
      contactPhone: '+91 11 2697 2251',
      createdAt: '2025-01-16T10:00:00Z',
      updatedAt: '2025-01-16T10:00:00Z'
    };

    const smileNgo: Organization = {
      id: 'org-ngo-5',
      name: 'Smile Foundation India',
      type: 'ngo',
      registrationNumber: 'DL-TRUST-2002-8812',
      darpanId: 'DL/2019/0210943',
      csr1Number: 'CSR00007823',
      panNumber: 'AAATS8812P',
      section80gNumber: 'DIT(E)/80G/2022-23/S-109',
      section12aNumber: '12A/2021-22/AAATS8812PE1',
      verificationStatus: 'verified',
      website: 'https://smilefoundationindia.org',
      logoUrl: 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=200&h=200&fit=crop',
      address: 'Vasant Kunj Institutional Area, Phase II',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110070',
      contactEmail: 'reach@smilefoundation.org',
      contactPhone: '+91 11 4312 3700',
      createdAt: '2025-01-20T10:00:00Z',
      updatedAt: '2025-01-20T10:00:00Z'
    };

    this.organizations.push(
      tataCorp, 
      infosysCorp, 
      relianceCorp, 
      hdfcCorp, 
      pendingCorp,
      pendingHeadCorp,
      akshayaNgo, 
      prathamNgo, 
      goonjNgo, 
      smileNgo, 
      pendingNgo,
      pendingHeadNgo
    );

    // 2. Users (Admin, Corporate users, NGO users with dedicated passwords)
    // Admin 1: Head of Overall (Apex Authority for Final Preview & Acceptance)
    const adminUser: User = {
      id: 'usr-admin-1',
      email: 'head.admin@csrconnect.gov.in',
      passwordHash,
      defaultPassword: 'HeadAdmin@CSR2025',
      fullName: 'Dr. Vikramaditya Sharma',
      role: 'admin',
      adminSubRole: 'head_admin',
      designation: 'Director General & Head of Overall CSR Regulatory Council (Apex Authority)',
      phone: '+91 11 2338 5214',
      isActive: true,
      createdAt: '2025-01-01T00:00:00Z',
      updatedAt: '2025-01-01T00:00:00Z'
    };

    // Admin 2: NGO Approving Admin (NITI Aayog & MCA NGO Registrar)
    const adminUser2: User = {
      id: 'usr-admin-2',
      email: 'ngo.admin@csrconnect.gov.in',
      passwordHash,
      defaultPassword: 'NgoAdmin@CSR2025',
      fullName: 'Pooja Sengupta',
      role: 'admin',
      adminSubRole: 'ngo_admin',
      designation: 'Joint Director & NGO Verification Officer (NITI Aayog / MCA)',
      phone: '+91 11 2309 6789',
      isActive: true,
      createdAt: '2025-01-02T00:00:00Z',
      updatedAt: '2025-01-02T00:00:00Z'
    };

    // Admin 3: Corporate Approving Admin (MCA Corporate Registrar)
    const adminUser3: User = {
      id: 'usr-admin-3',
      email: 'corp.admin@csrconnect.gov.in',
      passwordHash,
      defaultPassword: 'CorpAdmin@CSR2025',
      fullName: 'Harish Vardhan',
      role: 'admin',
      adminSubRole: 'corporate_admin',
      designation: 'Corporate Registrar & Section 135 Compliance Officer (MCA)',
      phone: '+91 11 2338 9912',
      isActive: true,
      createdAt: '2025-01-03T00:00:00Z',
      updatedAt: '2025-01-03T00:00:00Z'
    };

    const corpUser1: User = {
      id: 'usr-corp-1',
      email: 'csr@tatamotors.com',
      passwordHash,
      defaultPassword: 'Tata@Corp2025',
      fullName: 'Anita Deshmukh',
      role: 'corporate',
      organizationId: 'org-corp-1',
      designation: 'Head of Corporate Social Responsibility',
      phone: '+91 98201 12345',
      isActive: true,
      createdAt: '2025-01-10T10:00:00Z',
      updatedAt: '2025-01-10T10:00:00Z'
    };

    const corpUser2: User = {
      id: 'usr-corp-2',
      email: 'foundation@infosys.com',
      passwordHash,
      defaultPassword: 'Infosys@CSR2025',
      fullName: 'Rajesh Ramaswamy',
      role: 'corporate',
      organizationId: 'org-corp-2',
      designation: 'CSR Program Lead - Education & Healthcare',
      phone: '+91 98450 67890',
      isActive: true,
      createdAt: '2025-01-12T10:00:00Z',
      updatedAt: '2025-01-12T10:00:00Z'
    };

    const corpUser3: User = {
      id: 'usr-corp-3',
      email: 'csr@reliancefoundation.org',
      passwordHash,
      defaultPassword: 'Reliance@CSR2025',
      fullName: 'Meera Ambani-Kapoor',
      role: 'corporate',
      organizationId: 'org-corp-3',
      designation: 'EVP Rural Transformation & CSR Initiatives',
      phone: '+91 98200 99887',
      isActive: true,
      createdAt: '2025-01-05T10:00:00Z',
      updatedAt: '2025-01-05T10:00:00Z'
    };

    const corpUser4: User = {
      id: 'usr-corp-4',
      email: 'parivartan@hdfcbank.com',
      passwordHash,
      defaultPassword: 'Hdfc@Parivartan2025',
      fullName: 'Arunabh Sen',
      role: 'corporate',
      organizationId: 'org-corp-4',
      designation: 'CSR Director - Livelihoods & Financial Literacy',
      phone: '+91 98211 44332',
      isActive: true,
      createdAt: '2025-01-08T10:00:00Z',
      updatedAt: '2025-01-08T10:00:00Z'
    };

    const ngoUser1: User = {
      id: 'usr-ngo-1',
      email: 'contact@akshayapatra.org',
      passwordHash,
      defaultPassword: 'Akshaya@Meal2025',
      fullName: 'Sridhar Venkat',
      role: 'ngo',
      organizationId: 'org-ngo-1',
      designation: 'Chief Development Officer',
      phone: '+91 98800 45678',
      isActive: true,
      createdAt: '2025-01-15T09:00:00Z',
      updatedAt: '2025-01-15T09:00:00Z'
    };

    const ngoUser2: User = {
      id: 'usr-ngo-2',
      email: 'programs@pratham.org',
      passwordHash,
      defaultPassword: 'Pratham@Edu2025',
      fullName: 'Dr. Rukmini Banerji',
      role: 'ngo',
      organizationId: 'org-ngo-2',
      designation: 'Chief Executive Officer',
      phone: '+91 98111 23456',
      isActive: true,
      createdAt: '2025-01-18T11:00:00Z',
      updatedAt: '2025-01-18T11:00:00Z'
    };

    const ngoUser3: User = {
      id: 'usr-ngo-4',
      email: 'info@goonj.org',
      passwordHash,
      defaultPassword: 'Goonj@Welfare2025',
      fullName: 'Anshu Gupta',
      role: 'ngo',
      organizationId: 'org-ngo-4',
      designation: 'Founder Director',
      phone: '+91 98101 22334',
      isActive: true,
      createdAt: '2025-01-16T10:00:00Z',
      updatedAt: '2025-01-16T10:00:00Z'
    };

    const ngoUser4: User = {
      id: 'usr-ngo-5',
      email: 'reach@smilefoundation.org',
      passwordHash,
      defaultPassword: 'Smile@Health2025',
      fullName: 'Sanjeev Dham',
      role: 'ngo',
      organizationId: 'org-ngo-5',
      designation: 'Chief Operating Officer',
      phone: '+91 98188 55667',
      isActive: true,
      createdAt: '2025-01-20T10:00:00Z',
      updatedAt: '2025-01-20T10:00:00Z'
    };

    const ngoUser5: User = {
      id: 'usr-ngo-3',
      email: 'director@graminjalsuraksha.org',
      passwordHash,
      defaultPassword: 'Gramin@Jal2025',
      fullName: 'Mahaveer Singh Rathore',
      role: 'ngo',
      organizationId: 'org-ngo-3',
      designation: 'Managing Trustee',
      phone: '+91 94140 76543',
      isActive: true,
      createdAt: '2025-02-01T14:30:00Z',
      updatedAt: '2025-02-01T14:30:00Z'
    };

    const ngoUser6: User = {
      id: 'usr-ngo-6',
      email: 'contact@sevasankalp.org',
      passwordHash,
      defaultPassword: 'Seva@Bharat2025',
      fullName: 'Bhaskar Roy',
      role: 'ngo',
      organizationId: 'org-ngo-6',
      designation: 'General Secretary',
      phone: '+91 98110 33445',
      isActive: true,
      createdAt: '2025-02-15T10:00:00Z',
      updatedAt: '2025-02-15T10:00:00Z'
    };

    const corpUser5: User = {
      id: 'usr-corp-5',
      email: 'csr@bharatrenewables.com',
      passwordHash,
      defaultPassword: 'Bharat@Renew2025',
      fullName: 'Kunal Singhania',
      role: 'corporate',
      organizationId: 'org-corp-5',
      designation: 'Director CSR & Sustainability',
      phone: '+91 98119 88776',
      isActive: true,
      createdAt: '2025-02-20T10:00:00Z',
      updatedAt: '2025-02-20T10:00:00Z'
    };

    const corpUser6: User = {
      id: 'usr-corp-6',
      email: 'csr@apextelecominfra.in',
      passwordHash,
      defaultPassword: 'Apex@Telecom2025',
      fullName: 'Sanya Malhotra',
      role: 'corporate',
      organizationId: 'org-corp-6',
      designation: 'Head of CSR & Compliance',
      phone: '+91 98205 11223',
      isActive: true,
      createdAt: '2025-02-18T10:00:00Z',
      updatedAt: '2025-02-18T10:00:00Z'
    };

    this.users.push(
      adminUser, 
      adminUser2, 
      adminUser3, 
      corpUser1, 
      corpUser2, 
      corpUser3, 
      corpUser4, 
      corpUser5,
      corpUser6,
      ngoUser1, 
      ngoUser2, 
      ngoUser3, 
      ngoUser4, 
      ngoUser5,
      ngoUser6
    );

    // 3. Projects
    const project1: Project = {
      id: 'proj-1',
      ngoId: 'org-ngo-1',
      title: 'Mid-Day Nutrition & Fortified Meal Kitchens for 50,000 Rural Children',
      summary: 'Establishing 2 mega-centralized kitchens in Karnataka & Maharashtra to distribute hot, balanced, micronutrient-fortified meals daily to government school students.',
      description: 'Hunger and malnutrition are primary barriers to regular school attendance among underserved children. This project scales centralized state-of-the-art kitchens equipped with stainless steel automated cooking cauldrons, roti makers, and temperature-insulated delivery vans complying with FSSAI standards. Aligned directly with Schedule VII Item (i) Eradicating Hunger, Poverty and Malnutrition.',
      categoryId: 'hunger-health',
      targetBudget: 15000000, // INR 1.50 Crore
      raisedAmount: 12500000, // INR 1.25 Crore raised
      currency: 'INR',
      state: 'Karnataka',
      district: 'Ballari & Dharwad',
      expectedBeneficiaries: 50000,
      startDate: '2025-04-01',
      endDate: '2026-03-31',
      status: 'active',
      isFeatured: true,
      coverImage: '/src/assets/images/proj_nutrition_kitchen_1798293745352.jpg',
      createdAt: '2025-02-05T10:00:00Z',
      updatedAt: '2025-02-20T10:00:00Z',
      ngoName: 'The Akshaya Patra Foundation',
      ngoVerificationStatus: 'verified',
      categoryName: 'Eradicating Hunger, Poverty & Healthcare'
    };

    const project2: Project = {
      id: 'proj-2',
      ngoId: 'org-ngo-2',
      title: 'Read India: Digital Smart Classrooms & Foundational Literacy',
      summary: 'Upgrading 120 rural government primary schools with digital interactive learning kits, teacher pedagogical training, and foundational literacy libraries.',
      description: 'Addressing post-primary foundational learning gaps in rural India through evidence-backed Catch-Up teaching methodologies (Teaching at the Right Level - TaRL). Provides tablet-based vernacular storytelling apps, phonics kits, and extensive community library volunteer cohorts across 120 gram panchayats. Aligned with Schedule VII Item (ii) Promoting Education.',
      categoryId: 'education-skills',
      targetBudget: 8000000, // INR 80 Lakhs
      raisedAmount: 5000000, // INR 50 Lakhs raised
      currency: 'INR',
      state: 'Maharashtra',
      district: 'Pune & Satara',
      expectedBeneficiaries: 24000,
      startDate: '2025-05-01',
      endDate: '2026-04-30',
      status: 'active',
      isFeatured: true,
      coverImage: '/src/assets/images/proj_digital_classroom_1798293746040.jpg',
      createdAt: '2025-02-10T12:00:00Z',
      updatedAt: '2025-02-18T12:00:00Z',
      ngoName: 'Pratham Education Foundation',
      ngoVerificationStatus: 'verified',
      categoryName: 'Promoting Education & Livelihood Skills'
    };

    const project3: Project = {
      id: 'proj-3',
      ngoId: 'org-ngo-1',
      title: 'Solar Powered Rural Community Water Purifiers & Health Camps',
      summary: 'Installing 35 decentralized solar-powered RO filtration units in high-fluoride fluorosis-affected villages, alongside quarterly preventative health checkups.',
      description: 'Fluoride and heavy metals contaminate groundwater in arid taluks, causing severe fluorosis and kidney strain. This initiative installs robust reverse osmosis plants powered by 5kW solar arrays with IoT water quality telemetry, managed by local village water user associations (WUA). Complies with Schedule VII Item (iv) Environmental Sustainability and Safe Drinking Water.',
      categoryId: 'environmental-sustainability',
      targetBudget: 6500000, // INR 65 Lakhs
      raisedAmount: 0,
      currency: 'INR',
      state: 'Rajasthan',
      district: 'Nagaur & Barmer',
      expectedBeneficiaries: 18500,
      startDate: '2025-06-01',
      endDate: '2026-05-31',
      status: 'active',
      isFeatured: false,
      coverImage: '/src/assets/images/proj_solar_water_1798293746123.jpg',
      createdAt: '2025-02-15T15:00:00Z',
      updatedAt: '2025-02-15T15:00:00Z',
      ngoName: 'The Akshaya Patra Foundation',
      ngoVerificationStatus: 'verified',
      categoryName: 'Environmental Sustainability & Ecology'
    };

    const project4: Project = {
      id: 'proj-4',
      ngoId: 'org-ngo-4',
      title: 'Cloth for Work & Rural Infrastructure Regeneration Across Flood-Prone Zones',
      summary: 'Mobilizing rural communities in Bihar and Assam to rebuild embankments, repair village roads, and restore ponds in exchange for comprehensive dignity family survival kits.',
      description: 'Goonj channels urban surplus into a powerful community development currency. Villagers identify crucial community challenges—dredging irrigation channels, rebuilding earthen culverts, and constructing bio-toilets—and receive customized dignity material packs (clothing, tarpaulins, utensils, footwear) upon collective completion. Aligned with Schedule VII Item (x) Rural Development & Item (xii) Disaster Management.',
      categoryId: 'rural-development',
      targetBudget: 12000000, // INR 1.2 Crore
      raisedAmount: 8000000, // INR 80 Lakhs raised
      currency: 'INR',
      state: 'Bihar',
      district: 'Madhubani & Darbhanga',
      expectedBeneficiaries: 42000,
      startDate: '2025-03-01',
      endDate: '2026-02-28',
      status: 'active',
      isFeatured: true,
      coverImage: '/src/assets/images/proj_women_livelihood_1798293748759.jpg',
      createdAt: '2025-02-14T10:00:00Z',
      updatedAt: '2025-02-20T14:00:00Z',
      ngoName: 'Goonj Social Welfare Organization',
      ngoVerificationStatus: 'verified',
      categoryName: 'Rural Development Projects'
    };

    const project5: Project = {
      id: 'proj-5',
      ngoId: 'org-ngo-5',
      title: 'Smile on Wheels: Mobile Healthcare Clinics for 30 Remote Tribal Hamlets',
      summary: 'Deploying 3 custom all-terrain Mobile Medical Units equipped with diagnostic point-of-care analyzers, essential medicines, and doctor-paramedic teams for primary doorstep care.',
      description: 'Addressing extreme healthcare isolation in hilly tribal areas lacking PHC infrastructure. Providing free maternal health screenings, pediatric immunizations, non-communicable disease (diabetes & hypertension) diagnostics, and generic drug dispensation right at village haats and tribal hamlets. Aligned directly with Schedule VII Item (i) Promoting Healthcare and Preventive Health.',
      categoryId: 'hunger-health',
      targetBudget: 9000000, // INR 90 Lakhs
      raisedAmount: 6000000, // INR 60 Lakhs raised
      currency: 'INR',
      state: 'Odisha',
      district: 'Mayurbhanj & Rayagada',
      expectedBeneficiaries: 36000,
      startDate: '2025-04-15',
      endDate: '2026-04-14',
      status: 'active',
      isFeatured: true,
      coverImage: '/src/assets/images/proj_mobile_healthcare_1798293745654.jpg',
      createdAt: '2025-02-18T09:00:00Z',
      updatedAt: '2025-02-24T12:00:00Z',
      ngoName: 'Smile Foundation India',
      ngoVerificationStatus: 'verified',
      categoryName: 'Eradicating Hunger, Poverty & Healthcare'
    };

    this.projects.push(project1, project2, project3, project4, project5);

    // 4. Pledges
    const pledge1: Pledge = {
      id: 'pld-1',
      projectId: 'proj-1',
      corporateId: 'org-corp-1',
      pledgedByUserId: 'usr-corp-1',
      amount: 7500000, // INR 75 Lakhs
      currency: 'INR',
      status: 'disbursed',
      corporateNotes: 'Pledged under Tata Motors Affirmative Action CSR budget for FY 2025-26. Kitchen equipment and procurement tranche.',
      ngoNotes: 'Tranche 1 received and deployed towards procurement of steam cauldrons and custom delivery van bodies.',
      csrCycle: 'FY 2025-26',
      agreementReference: 'TM/CSR/2025/MOU-8821',
      disbursedAt: '2025-02-15T14:00:00Z',
      createdAt: '2025-02-08T11:00:00Z',
      updatedAt: '2025-02-15T14:00:00Z',
      projectTitle: project1.title,
      corporateName: 'Tata Motors CSR Foundation',
      ngoName: 'The Akshaya Patra Foundation',
      ngoId: 'org-ngo-1'
    };

    const pledge2: Pledge = {
      id: 'pld-2',
      projectId: 'proj-1',
      corporateId: 'org-corp-2',
      pledgedByUserId: 'usr-corp-2',
      amount: 5000000, // INR 50 Lakhs
      currency: 'INR',
      status: 'accepted',
      corporateNotes: 'Infosys Foundation commitment for Ballari rural school cluster feeding programs.',
      ngoNotes: 'Formal Board resolution passed and MoU signed. Awaiting corporate remittance dispatch.',
      csrCycle: 'FY 2025-26',
      agreementReference: 'INF/CSR/2025/AGR-1092',
      createdAt: '2025-02-12T09:30:00Z',
      updatedAt: '2025-02-14T16:00:00Z',
      projectTitle: project1.title,
      corporateName: 'Infosys Foundation',
      ngoName: 'The Akshaya Patra Foundation',
      ngoId: 'org-ngo-1'
    };

    const pledge3: Pledge = {
      id: 'pld-3',
      projectId: 'proj-2',
      corporateId: 'org-corp-2',
      pledgedByUserId: 'usr-corp-2',
      amount: 5000000, // INR 50 Lakhs
      currency: 'INR',
      status: 'disbursed',
      corporateNotes: 'Supported under Infosys Digital Education Initiative for rural Maharashtra primary schools.',
      ngoNotes: 'Fund utilization in progress for hardware tablets and teacher enablement camps.',
      csrCycle: 'FY 2025-26',
      agreementReference: 'INF/EDU/2025/MOU-3401',
      disbursedAt: '2025-02-22T10:00:00Z',
      createdAt: '2025-02-16T10:00:00Z',
      updatedAt: '2025-02-22T10:00:00Z',
      projectTitle: project2.title,
      corporateName: 'Infosys Foundation',
      ngoName: 'Pratham Education Foundation',
      ngoId: 'org-ngo-2'
    };

    const pledge4: Pledge = {
      id: 'pld-4',
      projectId: 'proj-4',
      corporateId: 'org-corp-3',
      pledgedByUserId: 'usr-corp-3',
      amount: 8000000, // INR 80 Lakhs
      currency: 'INR',
      status: 'disbursed',
      corporateNotes: 'Reliance Foundation disaster rehabilitation grant for North Bihar flood-affected panchayats.',
      ngoNotes: 'Funds disbursed via RTGS. Material kit assembly operational in Patna & Madhubani hubs.',
      csrCycle: 'FY 2025-26',
      agreementReference: 'REL/CSR/2025/DIS-0042',
      disbursedAt: '2025-02-26T16:00:00Z',
      createdAt: '2025-02-18T10:00:00Z',
      updatedAt: '2025-02-26T16:00:00Z',
      projectTitle: project4.title,
      corporateName: 'Reliance CSR Foundation',
      ngoName: 'Goonj Social Welfare Organization',
      ngoId: 'org-ngo-4'
    };

    const pledge5: Pledge = {
      id: 'pld-5',
      projectId: 'proj-5',
      corporateId: 'org-corp-4',
      pledgedByUserId: 'usr-corp-4',
      amount: 6000000, // INR 60 Lakhs
      currency: 'INR',
      status: 'accepted',
      corporateNotes: 'HDFC Parivartan Healthcare CSR allocation for tribal district medical vans in Odisha.',
      ngoNotes: 'MoU signed. Fabrication of custom medical diagnostic vans initiated with OEM vendor.',
      csrCycle: 'FY 2025-26',
      agreementReference: 'HDFC/PARI/2025/MED-912',
      createdAt: '2025-02-22T11:00:00Z',
      updatedAt: '2025-02-24T15:00:00Z',
      projectTitle: project5.title,
      corporateName: 'HDFC Bank Parivartan Foundation',
      ngoName: 'Smile Foundation India',
      ngoId: 'org-ngo-5'
    };

    this.pledges.push(pledge1, pledge2, pledge3, pledge4, pledge5);

    // 5. Milestones for proj-1 and proj-2
    const m1: Milestone = {
      id: 'mls-1',
      projectId: 'proj-1',
      title: 'Procurement & Installation of 1,200L Steam Cauldrons & Roti Lines',
      description: 'Procured heavy duty food-grade 304 stainless steel automated cooking vessels and setup water softener plant.',
      targetDate: '2025-05-30',
      completionDate: '2025-05-25',
      weightPercentage: 35,
      fundsAllocated: 5250000,
      status: 'completed',
      proofDescription: 'FSSAI inspection clearance certificate and OEM delivery challans verified.',
      createdAt: '2025-02-06T10:00:00Z',
      updatedAt: '2025-02-25T11:00:00Z'
    };

    const m2: Milestone = {
      id: 'mls-2',
      projectId: 'proj-1',
      title: 'Commissioning of 15 GPS-Tracked Insulated Meal Vans',
      description: 'Delivery fleet customized with insulated honeycomb racks to maintain food delivery temperature above 65°C.',
      targetDate: '2025-07-15',
      weightPercentage: 25,
      fundsAllocated: 3750000,
      status: 'in_progress',
      proofDescription: 'Vehicle chassis fabrication in progress at Hubballi workshop.',
      createdAt: '2025-02-06T10:00:00Z',
      updatedAt: '2025-02-20T10:00:00Z'
    };

    const m3: Milestone = {
      id: 'mls-3',
      projectId: 'proj-1',
      title: 'Rollout to 180 Government Primary Schools in Ballari & Dharwad',
      description: 'Daily operational feeding reaching initial 30,000 children; dietary tracking and mid-day meal attendance logs.',
      targetDate: '2025-10-30',
      weightPercentage: 40,
      fundsAllocated: 6000000,
      status: 'pending',
      createdAt: '2025-02-06T10:00:00Z',
      updatedAt: '2025-02-06T10:00:00Z'
    };

    const m4: Milestone = {
      id: 'mls-4',
      projectId: 'proj-2',
      title: 'Deployment of 120 Smart Learning Tablets & Offline Content Servers',
      description: 'Distribution of ruggedized solar-rechargeable tablets loaded with vernacular Marathi/English phonics modules.',
      targetDate: '2025-06-30',
      completionDate: '2025-06-20',
      weightPercentage: 50,
      fundsAllocated: 4000000,
      status: 'completed',
      proofDescription: 'School acknowledgment receipts signed by headmasters of all 120 partner schools.',
      createdAt: '2025-02-11T12:00:00Z',
      updatedAt: '2025-02-21T12:00:00Z'
    };

    const m5: Milestone = {
      id: 'mls-5',
      projectId: 'proj-4',
      title: 'Embankment Repair & Canal De-siltation Across 18 Flood-Prone Panchayats',
      description: 'Mobilized 4,800 community volunteers to rebuild earthen embankments, reinforce retention dykes, and clear agricultural drainage channels.',
      targetDate: '2025-05-15',
      completionDate: '2025-05-10',
      weightPercentage: 40,
      fundsAllocated: 4800000,
      status: 'completed',
      proofDescription: 'Geo-tagged field photographs and Gram Panchayat Pradhan sign-off certificates for all 18 completed embankment stretches.',
      createdAt: '2025-02-15T10:00:00Z',
      updatedAt: '2025-02-28T14:00:00Z'
    };

    const m6: Milestone = {
      id: 'mls-6',
      projectId: 'proj-4',
      title: 'Assembly & Distribution of 15,000 Dignity Family Survival Kits',
      description: 'Procured, quality-sorted, and distributed customized family packs containing durable tarpaulins, woolen garments, hygiene products, and cooking utensils.',
      targetDate: '2025-08-30',
      weightPercentage: 35,
      fundsAllocated: 4200000,
      status: 'in_progress',
      proofDescription: 'Material dispatch manifests from Patna central processing facility and biometric beneficiary distribution rosters.',
      createdAt: '2025-02-15T10:00:00Z',
      updatedAt: '2025-02-26T12:00:00Z'
    };

    const m7: Milestone = {
      id: 'mls-7',
      projectId: 'proj-4',
      title: 'Rebuilding of 24 Submerged Village Wooden Footbridges & Culverts',
      description: 'Restoring critical rural pedestrian connectivity between isolated farm settlements, schools, and primary health centers.',
      targetDate: '2025-11-30',
      weightPercentage: 25,
      fundsAllocated: 3000000,
      status: 'pending',
      createdAt: '2025-02-15T10:00:00Z',
      updatedAt: '2025-02-15T10:00:00Z'
    };

    const m8: Milestone = {
      id: 'mls-8',
      projectId: 'proj-5',
      title: 'Custom Fabrication & Medical Equipment Outfitting of 3 MMUs',
      description: 'Outfitted BharatBenz 4x4 chassis with automated biochemistry analyzers, ECG units, digital x-ray digitizers, and solar backup power.',
      targetDate: '2025-05-30',
      completionDate: '2025-05-20',
      weightPercentage: 50,
      fundsAllocated: 4500000,
      status: 'completed',
      proofDescription: 'OEM fabrication delivery challans, RTO fitness clearance, and medical device calibration certificates.',
      createdAt: '2025-02-19T09:00:00Z',
      updatedAt: '2025-02-25T11:00:00Z'
    };

    this.milestones.push(m1, m2, m3, m4, m5, m6, m7, m8);

    // 6. Impact Reports
    const impact1: ImpactReport = {
      id: 'imp-1',
      projectId: 'proj-1',
      title: 'Quarterly Nutrition & School Attendance Verification Report - Q1',
      reportingPeriod: 'Q1 FY 2025-26',
      beneficiariesReached: 32400,
      fundsUtilized: 4850000,
      narrativeSummary: 'During Q1, pilot kitchens served 1,820,000 meals across 140 schools. Independent block education officer logs show a 14.8% increase in daily girl student attendance and marked drop in classroom fatigue.',
      metricsData: {
        mealsServed: 1820000,
        schoolsCovered: 140,
        attendanceImprovementPct: '14.8%',
        caloriesPerMealAvg: 650
      },
      mediaUrls: [
        '/src/assets/images/proj_nutrition_kitchen_1798293745352.jpg',
        '/src/assets/images/proj_mobile_healthcare_1798293745654.jpg'
      ],
      verifiedByAdmin: true,
      submittedByUserId: 'usr-ngo-1',
      createdAt: '2025-02-24T10:00:00Z',
      updatedAt: '2025-02-26T10:00:00Z'
    };

    const impact2: ImpactReport = {
      id: 'imp-2',
      projectId: 'proj-2',
      title: 'Foundational Numeracy & Reading Assessment (ASER Baseline)',
      reportingPeriod: 'Mid-term Assessment 2025',
      beneficiariesReached: 16800,
      fundsUtilized: 3600000,
      narrativeSummary: 'Baseline reading evaluations evaluated Grade 3 students. Post 60-day TaRL intervention, children capable of reading standard Grade 2 text increased from 34% to 68%. 140 local community volunteers engaged.',
      metricsData: {
        studentsAssessed: 16800,
        readingLevel2AchievedPct: '68%',
        communityLibrariesActive: 120,
        teachersTrained: 260
      },
      mediaUrls: [
        '/src/assets/images/proj_digital_classroom_1798293746040.jpg'
      ],
      verifiedByAdmin: true,
      submittedByUserId: 'usr-ngo-2',
      createdAt: '2025-02-25T14:00:00Z',
      updatedAt: '2025-02-27T14:00:00Z'
    };

    const impact3: ImpactReport = {
      id: 'imp-3',
      projectId: 'proj-4',
      title: 'Monsoon Preparedness & Rural Infrastructure Restoration Field Audit',
      reportingPeriod: 'Pre-Monsoon FY 2025-26',
      beneficiariesReached: 29500,
      fundsUtilized: 5400000,
      narrativeSummary: 'Villagers across Madhubani and Darbhanga successfully reinforced 34 kilometers of river embankments and desilted 16 community irrigation retention tanks before monsoon surges. 11,400 dignity family survival kits were distributed as economic catalysts, averting household distress migration.',
      metricsData: {
        embankmentsRestoredKm: 34,
        waterTanksDesilted: 16,
        familyKitsDistributed: 11400,
        villagesSecuredFromBreaches: 22
      },
      mediaUrls: [
        '/src/assets/images/proj_women_livelihood_1798293748759.jpg',
        '/src/assets/images/proj_solar_water_1798293746123.jpg'
      ],
      verifiedByAdmin: true,
      submittedByUserId: 'usr-ngo-4',
      createdAt: '2025-02-26T15:00:00Z',
      updatedAt: '2025-02-28T16:00:00Z'
    };

    this.impactReports.push(impact1, impact2, impact3);

    // 7. Documents (Compliance & Receipts)
    const doc1: DocumentRecord = {
      id: 'doc-1',
      organizationId: 'org-ngo-1',
      documentType: 'csr_1_certificate',
      fileName: 'AkshayaPatra_MCA_CSR1_Registration.pdf',
      fileUrl: 'https://csrconnect.in/docs/akshayapatra_csr1.pdf',
      fileSizeBytes: 245000,
      verificationStatus: 'verified',
      uploadedByUserId: 'usr-ngo-1',
      createdAt: '2025-01-15T09:30:00Z'
    };

    const doc2: DocumentRecord = {
      id: 'doc-2',
      organizationId: 'org-ngo-1',
      documentType: 'section_80g',
      fileName: 'IncomeTax_80G_Perpetual_Exemption.pdf',
      fileUrl: 'https://csrconnect.in/docs/akshayapatra_80g.pdf',
      fileSizeBytes: 520000,
      verificationStatus: 'verified',
      uploadedByUserId: 'usr-ngo-1',
      createdAt: '2025-01-15T09:32:00Z'
    };

    const doc3: DocumentRecord = {
      id: 'doc-3',
      organizationId: 'org-ngo-3',
      documentType: 'csr_1_certificate',
      fileName: 'Gramin_Jal_MCA_Form_CSR1_Submitted.pdf',
      fileUrl: 'https://csrconnect.in/docs/gramin_jal_csr1.pdf',
      fileSizeBytes: 310000,
      verificationStatus: 'pending',
      uploadedByUserId: 'usr-ngo-3',
      createdAt: '2025-02-01T15:00:00Z'
    };

    const doc4: DocumentRecord = {
      id: 'doc-4',
      organizationId: 'org-ngo-3',
      documentType: 'darpan_id_proof',
      fileName: 'NITI_Aayog_NGO_Darpan_Certificate.pdf',
      fileUrl: 'https://csrconnect.in/docs/gramin_jal_darpan.pdf',
      fileSizeBytes: 420000,
      verificationStatus: 'pending',
      uploadedByUserId: 'usr-ngo-3',
      createdAt: '2025-02-01T15:05:00Z'
    };

    const doc5: DocumentRecord = {
      id: 'doc-5',
      projectId: 'proj-1',
      milestoneId: 'mls-1',
      documentType: 'fund_utilization_receipt',
      fileName: 'Kitchen_Equipment_Vendor_Invoice_Receipt.pdf',
      fileUrl: 'https://csrconnect.in/docs/receipts/inv-2025-881.pdf',
      fileSizeBytes: 180000,
      verificationStatus: 'verified',
      uploadedByUserId: 'usr-ngo-1',
      createdAt: '2025-02-25T11:05:00Z'
    };

    const doc6: DocumentRecord = {
      id: 'doc-6',
      organizationId: 'org-ngo-4',
      documentType: 'csr_1_certificate',
      fileName: 'Goonj_MCA_Form_CSR1_Certificate.pdf',
      fileUrl: 'https://csrconnect.in/docs/goonj_mca_csr1.pdf',
      fileSizeBytes: 340000,
      verificationStatus: 'verified',
      uploadedByUserId: 'usr-ngo-4',
      createdAt: '2025-01-20T10:00:00Z'
    };

    const doc7: DocumentRecord = {
      id: 'doc-7',
      organizationId: 'org-ngo-4',
      documentType: 'section_80g',
      fileName: 'Goonj_IncomeTax_80G_Perpetual_Order.pdf',
      fileUrl: 'https://csrconnect.in/docs/goonj_80g_tax.pdf',
      fileSizeBytes: 490000,
      verificationStatus: 'verified',
      uploadedByUserId: 'usr-ngo-4',
      createdAt: '2025-01-20T10:05:00Z'
    };

    const doc8: DocumentRecord = {
      id: 'doc-8',
      projectId: 'proj-4',
      milestoneId: 'mls-5',
      documentType: 'fund_utilization_receipt',
      fileName: 'Embankment_Engineering_Audit_Signoff_Receipt.pdf',
      fileUrl: 'https://csrconnect.in/docs/receipts/goonj_embankment_audit.pdf',
      fileSizeBytes: 620000,
      verificationStatus: 'verified',
      uploadedByUserId: 'usr-ngo-4',
      createdAt: '2025-02-28T14:10:00Z'
    };

    const doc9: DocumentRecord = {
      id: 'doc-9',
      organizationId: 'org-ngo-6',
      documentType: 'csr_1_certificate',
      fileName: 'SevaSankalp_MCA_CSR1_Filing.pdf',
      fileUrl: 'https://csrconnect.in/docs/sevasankalp_csr1.pdf',
      fileSizeBytes: 290000,
      verificationStatus: 'verified', // Verified by Stage 1 NGO Admin
      uploadedByUserId: 'usr-ngo-6',
      createdAt: '2025-02-16T10:00:00Z'
    };

    const doc10: DocumentRecord = {
      id: 'doc-10',
      organizationId: 'org-ngo-6',
      documentType: 'section_80g',
      fileName: 'SevaSankalp_80G_Exemption_Order.pdf',
      fileUrl: 'https://csrconnect.in/docs/sevasankalp_80g.pdf',
      fileSizeBytes: 380000,
      verificationStatus: 'verified', // Verified by Stage 1 NGO Admin
      uploadedByUserId: 'usr-ngo-6',
      createdAt: '2025-02-16T10:15:00Z'
    };

    const doc11: DocumentRecord = {
      id: 'doc-11',
      organizationId: 'org-corp-5',
      documentType: 'audit_report',
      fileName: 'BharatRenewables_CIN_RoC_Certificate.pdf',
      fileUrl: 'https://csrconnect.in/docs/bharat_roc_cin.pdf',
      fileSizeBytes: 540000,
      verificationStatus: 'pending',
      uploadedByUserId: 'usr-corp-5',
      createdAt: '2025-02-20T11:00:00Z'
    };

    const doc12: DocumentRecord = {
      id: 'doc-12',
      organizationId: 'org-corp-6',
      documentType: 'audit_report',
      fileName: 'ApexTelecom_Sec135_CSR_Committee_Resolution.pdf',
      fileUrl: 'https://csrconnect.in/docs/apex_sec135_resolution.pdf',
      fileSizeBytes: 410000,
      verificationStatus: 'verified', // Verified by Stage 1 Corporate Admin
      uploadedByUserId: 'usr-corp-6',
      createdAt: '2025-02-19T14:30:00Z'
    };

    this.documents.push(doc1, doc2, doc3, doc4, doc5, doc6, doc7, doc8, doc9, doc10, doc11, doc12);

    // 8. Seed initial verified Escrow Payment Transactions for Payment History & Receipts
    this.transactions.push(
      {
        id: 'TXN_20250218_TATA01',
        receiptNumber: 'CSR-REC-2025-418920',
        projectId: 'proj-1',
        projectTitle: project1.title,
        ngoId: project1.ngoId,
        ngoName: 'The Akshaya Patra Foundation',
        corporateId: 'org-corp-1',
        donorName: 'Tata Motors CSR Foundation',
        donorEmail: 'csr@tatamotors.com',
        donorPan: 'AAACT2020K',
        donorType: 'corporate',
        amount: 7500000,
        currency: 'INR',
        paymentMethod: 'bank_transfer',
        paymentDetails: {
          bankName: 'HDFC Bank Corporate Escrow',
          utrNumber: 'HDFCR520250218994128',
          csrCycle: 'FY 2025-26',
          trancheLabel: 'Tranche 1 (50% Mobilization)',
          frequency: 'one_time',
          authCode: 'AUTH-RTGS-92K4'
        },
        section80gExemptionNumber: 'DIT(E)/80G/2021-22/A-412',
        darpanId: 'KA/2017/0158421',
        csr1Number: 'CSR00001248',
        status: 'completed',
        pledgeId: 'pld-1',
        createdAt: '2025-02-18T11:24:00Z'
      },
      {
        id: 'TXN_20250221_INFY02',
        receiptNumber: 'CSR-REC-2025-582104',
        projectId: 'proj-2',
        projectTitle: project2.title,
        ngoId: project2.ngoId,
        ngoName: 'Pratham Education Foundation',
        corporateId: 'org-corp-2',
        donorName: 'Infosys Foundation',
        donorEmail: 'csr@infosys.org',
        donorPan: 'AAACI8511E',
        donorType: 'corporate',
        amount: 5000000,
        currency: 'INR',
        paymentMethod: 'netbanking',
        paymentDetails: {
          bankName: 'ICICI Bank',
          csrCycle: 'FY 2025-26',
          trancheLabel: 'Full Allocation',
          frequency: 'one_time',
          authCode: 'NET-741029'
        },
        section80gExemptionNumber: 'CIT(E)/80G/2020-21/P-889',
        darpanId: 'MH/2016/0112945',
        csr1Number: 'CSR00000842',
        status: 'completed',
        pledgeId: 'pld-2',
        createdAt: '2025-02-21T09:15:00Z'
      }
    );
  }
}

export const store = new MemoryStore();
