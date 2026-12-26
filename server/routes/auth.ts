import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { store } from '../store';
import { User, Organization, UserRole } from '../types';
import { generateToken, authenticateToken, AuthenticatedRequest } from '../auth';

const router = Router();

// GET /api/auth/demo-accounts - Returns quick demo login profiles
router.get('/demo-accounts', (req, res) => {
  const demoList = [
    // 1. Corporate Accounts
    {
      role: 'corporate',
      label: 'Tata Motors CSR Foundation',
      email: 'csr@tatamotors.com',
      password: 'Tata@Corp2025',
      name: 'Anita Deshmukh',
      orgName: 'Tata Motors CSR Foundation',
      designation: 'Head of Corporate Social Responsibility',
      badge: 'Budget ₹2.5 Cr',
      description: 'Corporate Donor focusing on hunger eradication and affirmative action.'
    },
    {
      role: 'corporate',
      label: 'Infosys Foundation',
      email: 'foundation@infosys.com',
      password: 'Infosys@CSR2025',
      name: 'Rajesh Ramaswamy',
      orgName: 'Infosys Foundation',
      designation: 'CSR Program Lead - Education',
      badge: 'Budget ₹5.0 Cr',
      description: 'Corporate Donor supporting digital smart education & healthcare.'
    },
    {
      role: 'corporate',
      label: 'Reliance CSR Foundation',
      email: 'csr@reliancefoundation.org',
      password: 'Reliance@CSR2025',
      name: 'Meera Ambani-Kapoor',
      orgName: 'Reliance CSR Foundation',
      designation: 'EVP Rural Transformation',
      badge: 'Budget ₹10.0 Cr',
      description: 'Corporate Donor focusing on disaster rehabilitation and rural livelihoods.'
    },
    {
      role: 'corporate',
      label: 'HDFC Bank Parivartan Foundation',
      email: 'parivartan@hdfcbank.com',
      password: 'Hdfc@Parivartan2025',
      name: 'Arunabh Sen',
      orgName: 'HDFC Bank Parivartan Foundation',
      designation: 'CSR Director - Livelihoods',
      badge: 'Budget ₹7.5 Cr',
      description: 'Corporate Donor funding mobile healthcare and rural education.'
    },

    // 2. NGO Accounts
    {
      role: 'ngo',
      label: 'The Akshaya Patra Foundation',
      email: 'contact@akshayapatra.org',
      password: 'Akshaya@Meal2025',
      name: 'Sridhar Venkat',
      orgName: 'The Akshaya Patra Foundation',
      designation: 'Chief Development Officer',
      badge: 'Verified (CSR-1 / 80G)',
      description: 'Verified NGO running mega-kitchen mid-day meals for 50,000 children.'
    },
    {
      role: 'ngo',
      label: 'Pratham Education Foundation',
      email: 'programs@pratham.org',
      password: 'Pratham@Edu2025',
      name: 'Dr. Rukmini Banerji',
      orgName: 'Pratham Education Foundation',
      designation: 'Chief Executive Officer',
      badge: 'Verified (CSR-1 / 80G)',
      description: 'Verified NGO driving Read India digital smart classrooms & foundational literacy.'
    },
    {
      role: 'ngo',
      label: 'Goonj Social Welfare Organization',
      email: 'info@goonj.org',
      password: 'Goonj@Welfare2025',
      name: 'Anshu Gupta',
      orgName: 'Goonj Social Welfare Organization',
      designation: 'Founder Director',
      badge: 'Verified (CSR-1 / 80G)',
      description: 'Verified NGO spearheading Cloth for Work & rural flood disaster rehabilitation.'
    },
    {
      role: 'ngo',
      label: 'Smile Foundation India',
      email: 'reach@smilefoundation.org',
      password: 'Smile@Health2025',
      name: 'Sanjeev Dham',
      orgName: 'Smile Foundation India',
      designation: 'Chief Operating Officer',
      badge: 'Verified (CSR-1 / 80G)',
      description: 'Verified NGO operating mobile medical vans across remote tribal districts.'
    },
    {
      role: 'ngo',
      label: 'Gramin Jal & Urja Suraksha Trust',
      email: 'director@graminjalsuraksha.org',
      password: 'Gramin@Jal2025',
      name: 'Mahaveer Singh Rathore',
      orgName: 'Gramin Jal & Urja Suraksha Trust',
      designation: 'Managing Trustee',
      badge: 'Pending Verification',
      description: 'Grassroots NGO awaiting regulatory audit of Darpan certificate and CSR-1.'
    },

    // 3. Admin Accounts (3-Tier Governance Hierarchy)
    {
      role: 'admin',
      adminSubRole: 'head_admin',
      label: '1. Head of Overall CSR Oversight (Apex Authority)',
      email: 'head.admin@csrconnect.gov.in',
      password: 'HeadAdmin@CSR2025',
      name: 'Dr. Vikramaditya Sharma',
      orgName: 'Ministry of Corporate Affairs (MCA) & Apex Council',
      designation: 'Director General & Head of Overall CSR Regulatory Council',
      badge: 'Tier-2 Apex Head Admin',
      description: 'Performs final preview and statutory acceptance of both NGOs and Corporates after departmental approvals.'
    },
    {
      role: 'admin',
      adminSubRole: 'ngo_admin',
      label: '2. NGO Approving Admin (NITI Aayog / MCA)',
      email: 'ngo.admin@csrconnect.gov.in',
      password: 'NgoAdmin@CSR2025',
      name: 'Pooja Sengupta',
      orgName: 'NITI Aayog Voluntary Sector & Darpan Division',
      designation: 'Joint Director & NGO Verification Officer',
      badge: 'Tier-1 NGO Approver',
      description: 'Vets NGO registration dossiers, NITI Aayog Darpan ID, Form CSR-1, and 80G tax orders, then recommends to Head Admin.'
    },
    {
      role: 'admin',
      adminSubRole: 'corporate_admin',
      label: '3. Corporate Approving Admin (MCA Registrar)',
      email: 'corp.admin@csrconnect.gov.in',
      password: 'CorpAdmin@CSR2025',
      name: 'Harish Vardhan',
      orgName: 'Ministry of Corporate Affairs (MCA)',
      designation: 'Corporate Registrar & Section 135 Compliance Officer',
      badge: 'Tier-1 Corporate Approver',
      description: 'Vets Corporate company registrations, CIN, RoC filings, and CSR Committee constitution, then recommends to Head Admin.'
    }
  ];

  res.json({ success: true, accounts: demoList });
});

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
  try {
    const { 
      email, 
      password, 
      fullName, 
      role, 
      designation, 
      phone, 
      orgName, 
      orgState, 
      orgCity,
      registrationNumber,
      darpanId,
      csr1Number,
      annualCsrBudget,
      adminPasscode
    } = req.body;

    if (!email || !password || !fullName || !role) {
      return res.status(400).json({ success: false, error: 'Email, password, full name, and role are required' });
    }

    if (!['corporate', 'ngo', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, error: 'Role must be corporate, ngo, or admin' });
    }

    const existingUser = store.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
      return res.status(400).json({ success: false, error: 'An account with this email/ID already exists' });
    }

    let orgId: string | undefined = undefined;

    // Create organization if corporate or NGO or admin department
    if (role === 'corporate' || role === 'ngo') {
      if (!orgName || !orgState) {
        return res.status(400).json({ success: false, error: 'Organization name and state are required' });
      }

      const newOrg: Organization = {
        id: `org-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        name: orgName,
        type: role as 'corporate' | 'ngo',
        registrationNumber: registrationNumber || undefined,
        darpanId: role === 'ngo' ? darpanId : undefined,
        csr1Number: role === 'ngo' ? csr1Number : undefined,
        verificationStatus: 'pending', // Both Corporate and NGO go through multi-tier vetting: Department Approver -> Head Admin!
        state: orgState,
        city: orgCity || '',
        contactEmail: email,
        contactPhone: phone,
        annualCsrBudget: role === 'corporate' && annualCsrBudget ? Number(annualCsrBudget) : undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      store.organizations.push(newOrg);
      orgId = newOrg.id;
    } else if (role === 'admin') {
      // Optional admin org
      if (orgName) {
        const adminOrg: Organization = {
          id: `org-admin-${Date.now()}`,
          name: orgName,
          type: 'corporate', // Placeholder type
          verificationStatus: 'verified',
          state: orgState || 'Delhi',
          city: orgCity || 'New Delhi',
          contactEmail: email,
          contactPhone: phone,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        store.organizations.push(adminOrg);
        orgId = adminOrg.id;
      }
    }

    const passwordHash = await bcrypt.hash(password, 8);
    const newUser: User = {
      id: `usr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      email: email.toLowerCase(),
      passwordHash,
      defaultPassword: password, // Retain for demo review & display
      fullName,
      role: role as UserRole,
      adminSubRole: role === 'admin' ? 'head_admin' : undefined,
      organizationId: orgId,
      designation: designation || (role === 'admin' ? 'Regulatory Compliance Auditor' : role === 'ngo' ? 'Project Director' : 'CSR Executive'),
      phone: phone || '',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    store.users.push(newUser);

    const token = generateToken({
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
      adminSubRole: newUser.adminSubRole,
      organizationId: newUser.organizationId
    });

    const organization = orgId ? store.organizations.find(o => o.id === orgId) : null;

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        fullName: newUser.fullName,
        role: newUser.role,
        adminSubRole: newUser.adminSubRole,
        organizationId: newUser.organizationId,
        designation: newUser.designation,
        defaultPassword: newUser.defaultPassword
      },
      organization
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Signup failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }

    let searchEmail = email.toLowerCase().trim();
    // Support admin aliases
    if (searchEmail === 'admin@csrconnect.gov.in') searchEmail = 'head.admin@csrconnect.gov.in';
    if (searchEmail === 'auditor@niti.gov.in') searchEmail = 'ngo.admin@csrconnect.gov.in';
    if (searchEmail === 'inspector@mca.gov.in') searchEmail = 'corp.admin@csrconnect.gov.in';

    const user = store.users.find(u => 
      u.email.toLowerCase() === searchEmail || 
      u.email.toLowerCase() === email.toLowerCase().trim()
    );
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid email/ID or password' });
    }

    // Check password: allow bcrypt hash match OR user.defaultPassword match OR universal demo fallback 'password123'
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    const isDefaultMatch = Boolean(user.defaultPassword && user.defaultPassword === password);
    const isFallbackMatch = password === 'password123';

    if (!isMatch && !isDefaultMatch && !isFallbackMatch) {
      return res.status(401).json({ success: false, error: 'Invalid email/ID or password' });
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      adminSubRole: user.adminSubRole,
      organizationId: user.organizationId
    });

    const organization = user.organizationId ? store.organizations.find(o => o.id === user.organizationId) : null;

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        adminSubRole: user.adminSubRole,
        organizationId: user.organizationId,
        designation: user.designation,
        defaultPassword: user.defaultPassword
      },
      organization
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Login failed' });
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, (req: AuthenticatedRequest, res) => {
  const user = store.users.find(u => u.id === req.user!.userId);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  const organization = user.organizationId ? store.organizations.find(o => o.id === user.organizationId) : null;

  res.json({
    success: true,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      adminSubRole: user.adminSubRole,
      organizationId: user.organizationId,
      designation: user.designation,
      phone: user.phone
    },
    organization
  });
});

export default router;
