import { Router } from 'express';
import { store } from '../store';
import { PaymentTransaction, PaymentReceipt, Pledge, PaymentMethodType, PaymentFrequency } from '../types';
import { optionalToken, AuthenticatedRequest } from '../auth';

const router = Router();

const VALID_METHODS: PaymentMethodType[] = ['card', 'netbanking', 'bank_transfer', 'csr_wallet'];
const MIN_PAYMENT_AMOUNT = 100000; // ₹1 Lakh
const MAX_PAYMENT_AMOUNT = 100000000; // ₹10 Crore

function numberToIndianWords(input: number): string {
  const numValue = Math.floor(Math.max(0, Number.isFinite(input) ? input : 0));
  if (numValue === 0) return 'Zero Rupees Only';

  let num = numValue;
  const a = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertLessThanThousand(n: number): string {
    let str = '';
    if (n >= 100) {
      str += a[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
    }
    if (n >= 20) {
      str += b[Math.floor(n / 10)] + ' ';
      n %= 10;
    }
    if (n > 0) {
      str += a[n] + ' ';
    }
    return str.trim();
  }

  const crore = Math.floor(num / 10000000);
  num %= 10000000;
  const lakh = Math.floor(num / 100000);
  num %= 100000;
  const thousand = Math.floor(num / 1000);
  num %= 1000;
  const hundred = num;

  let res = '';
  if (crore > 0) res += convertLessThanThousand(crore) + ' Crore ';
  if (lakh > 0) res += convertLessThanThousand(lakh) + ' Lakh ';
  if (thousand > 0) res += convertLessThanThousand(thousand) + ' Thousand ';
  if (hundred > 0) res += convertLessThanThousand(hundred) + ' ';

  return res.trim() + ' Rupees Only';
}

function buildReceiptFromTransaction(txn: PaymentTransaction): PaymentReceipt {
  const project = store.projects.find((p) => p.id === txn.projectId);
  const ngo = store.organizations.find((o) => o.id === txn.ngoId);
  const corporateOrg = txn.corporateId ? store.organizations.find((o) => o.id === txn.corporateId) : undefined;
  const category = project ? store.categories.find((c) => c.id === project.categoryId) : undefined;

  const paymentRef =
    txn.paymentDetails.utrNumber ||
    txn.paymentDetails.upiId ||
    (txn.paymentDetails.cardLast4 ? `${txn.paymentDetails.cardBrand || 'CARD'} •••• ${txn.paymentDetails.cardLast4}` : '') ||
    txn.paymentDetails.bankName ||
    txn.paymentDetails.authCode ||
    'ESCROW_VERIFIED';

  return {
    receiptNumber: txn.receiptNumber,
    transactionId: txn.id,
    date: txn.createdAt,
    donorName: txn.donorName,
    donorEmail: txn.donorEmail,
    donorPan: txn.donorPan,
    donorGstin: txn.donorGstin,
    donorType: txn.donorType,
    corporateName: corporateOrg?.name,
    corporateCin: corporateOrg?.cinNumber || corporateOrg?.registrationNumber,
    amount: txn.amount,
    taxBenefit80G: Math.round(txn.amount * 0.5),
    amountInWords: numberToIndianWords(txn.amount),
    projectTitle: txn.projectTitle,
    scheduleItem: category?.scheduleItem || 'Schedule VII',
    categoryName: category?.name || 'CSR Social Impact Initiative',
    ngoName: txn.ngoName,
    ngoDarpanId: txn.darpanId || ngo?.darpanId || 'Verified',
    ngoCsr1Number: txn.csr1Number || ngo?.csr1Number || 'CSR00019284',
    ngoPan: ngo?.panNumber || 'AAATN9821C',
    section80gNumber: txn.section80gExemptionNumber,
    paymentMethod: txn.paymentMethod,
    paymentRef,
    trancheLabel: txn.paymentDetails.trancheLabel,
    frequency: txn.paymentDetails.frequency,
    csrCycle: txn.paymentDetails.csrCycle,
    authCode: txn.paymentDetails.authCode || 'AUTH-OK'
  };
}

// POST /api/payments/checkout
router.post('/checkout', optionalToken, (req: AuthenticatedRequest, res) => {
  try {
    const {
      projectId,
      amount,
      paymentMethod = 'netbanking',
      paymentDetails = {},
      donorName,
      donorEmail,
      donorPan,
      donorGstin,
      donorType = 'corporate',
      pledgeId,
      corporateNotes,
      csrCycle,
      trancheLabel,
      frequency = 'one_time'
    } = req.body;

    const parsedAmount = Math.round(Number(amount));
    if (!projectId || !Number.isFinite(parsedAmount) || parsedAmount < MIN_PAYMENT_AMOUNT) {
      return res.status(400).json({
        success: false,
        error: 'Minimum CSR contribution amount is ₹1,00,000 (₹1 Lakh).'
      });
    }

    if (parsedAmount > MAX_PAYMENT_AMOUNT) {
      return res.status(400).json({
        success: false,
        error: 'Maximum single CSR transfer amount is ₹10,00,00,000 (₹10 Crore). Please split into tranches.'
      });
    }

    if (!VALID_METHODS.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        error: 'Unsupported payment method for high-value CSR grants (₹1L – ₹10 Cr). Please use Net Banking, RTGS / Escrow, Corporate Card, or CSR Wallet.'
      });
    }

    const project = store.projects.find((p) => p.id === projectId);
    if (!project) {
      return res.status(404).json({ success: false, error: 'Target CSR initiative not found.' });
    }

    const ngo = store.organizations.find((o) => o.id === project.ngoId);
    const corporateOrgId = req.user?.organizationId;
    const corporateOrg = corporateOrgId ? store.organizations.find((o) => o.id === corporateOrgId) : null;

    // Validate Corporate CSR Wallet balance if paying via csr_wallet
    if (paymentMethod === 'csr_wallet') {
      if (req.user?.role !== 'corporate' || !corporateOrg) {
        return res.status(403).json({
          success: false,
          error: 'CSR Treasury Wallet is available only to signed-in Corporate accounts.'
        });
      }
      const annualBudget = corporateOrg.annualCsrBudget || 20000000;
      const existingDisbursed = store.pledges
        .filter((p) => p.corporateId === corporateOrg.id && p.id !== pledgeId && p.status !== 'rejected')
        .reduce((sum, p) => sum + p.amount, 0);
      const remaining = Math.max(0, annualBudget - existingDisbursed);
      if (parsedAmount > remaining) {
        return res.status(400).json({
          success: false,
          error: `Insufficient CSR Treasury Wallet balance (₹${remaining.toLocaleString('en-IN')} available). Choose another payment method or lower the tranche amount.`
        });
      }
    }

    const txnId = `TXN_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    const receiptNumber = `CSR-REC-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const authCode =
      paymentDetails.authCode ||
      `AUTH-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const timestamp = new Date().toISOString();

    // Handle Pledge Linkage or Creation (prevents double counting!)
    let targetPledge: Pledge | undefined;
    if (pledgeId) {
      targetPledge = store.pledges.find((p) => p.id === pledgeId);
      if (targetPledge) {
        targetPledge.status = 'disbursed';
        targetPledge.disbursedAt = timestamp;
        targetPledge.updatedAt = timestamp;
        const noteAppend = corporateNotes || `Disbursed via ${paymentMethod.toUpperCase()} (${receiptNumber})`;
        targetPledge.corporateNotes = noteAppend;
      }
    } else if (req.user?.role === 'corporate' && corporateOrgId) {
      targetPledge = {
        id: `pld-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        projectId: project.id,
        corporateId: corporateOrgId,
        pledgedByUserId: req.user.userId,
        amount: parsedAmount,
        currency: 'INR',
        status: 'disbursed',
        corporateNotes:
          corporateNotes ||
          `${trancheLabel ? `${trancheLabel} · ` : ''}Paid via ${paymentMethod.toUpperCase()} (${receiptNumber})`,
        csrCycle: csrCycle || 'FY 2025-26',
        agreementReference: `CSR/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
        createdAt: timestamp,
        updatedAt: timestamp,
        disbursedAt: timestamp,
        projectTitle: project.title,
        corporateName: corporateOrg ? corporateOrg.name : donorName || 'Corporate Contributor',
        ngoName: ngo ? ngo.name : project.ngoName || 'NGO Partner',
        ngoId: project.ngoId
      };
      store.pledges.unshift(targetPledge);
    }

    const effectiveDonorName = (donorName || corporateOrg?.name || req.user?.email || 'CSR Contributor').trim();
    const effectivePan = (donorPan || corporateOrg?.panNumber || '').trim().toUpperCase() || undefined;
    const effectiveGstin = (donorGstin || '').trim().toUpperCase() || undefined;
    const validFrequency: PaymentFrequency = ['one_time', 'monthly', 'quarterly'].includes(frequency)
      ? frequency
      : 'one_time';

    const transaction: PaymentTransaction = {
      id: txnId,
      receiptNumber,
      projectId: project.id,
      projectTitle: project.title,
      ngoId: project.ngoId,
      ngoName: ngo?.name || project.ngoName || 'Registered NGO',
      corporateId: corporateOrgId,
      donorName: effectiveDonorName,
      donorEmail: (donorEmail || req.user?.email || 'donor@csrconnect.in').trim(),
      donorPan: effectivePan,
      donorGstin: effectiveGstin,
      donorType: donorType || (req.user?.role === 'corporate' ? 'corporate' : 'individual'),
      amount: parsedAmount,
      currency: 'INR',
      paymentMethod,
      paymentDetails: {
        ...paymentDetails,
        authCode,
        corporateNotes,
        csrCycle: csrCycle || 'FY 2025-26',
        trancheLabel: trancheLabel || 'Full Disbursement',
        frequency: validFrequency
      },
      section80gExemptionNumber: ngo?.section80gNumber || 'CIT/EXEMP/80G/2021/DEL/4982',
      darpanId: ngo?.darpanId || 'DL/2019/0239102',
      csr1Number: ngo?.csr1Number || 'CSR00019284',
      status: 'completed',
      pledgeId: targetPledge?.id,
      createdAt: timestamp
    };

    store.transactions.unshift(transaction);

    // Recalculate project raisedAmount cleanly (no double-counting!)
    store.recalculateProjectRaised(project.id);

    const receipt = buildReceiptFromTransaction(transaction);

    res.status(200).json({
      success: true,
      message: 'CSR payment executed and disbursed successfully!',
      transaction,
      receipt,
      project: {
        id: project.id,
        raisedAmount: project.raisedAmount,
        targetBudget: project.targetBudget,
        status: project.status
      }
    });
  } catch (err: any) {
    console.error('Payment checkout error:', err);
    res.status(500).json({ success: false, error: err.message || 'Payment transaction failed' });
  }
});

// GET /api/payments/receipt/:id
router.get('/receipt/:id', (req, res) => {
  const { id } = req.params;
  const txn = store.transactions.find((t) => t.id === id || t.receiptNumber === id);
  if (!txn) {
    return res.status(404).json({ success: false, error: 'Receipt not found' });
  }
  res.json({ success: true, receipt: buildReceiptFromTransaction(txn) });
});

// GET /api/payments/history
router.get('/history', optionalToken, (req: AuthenticatedRequest, res) => {
  let list = [...store.transactions];
  if (req.user?.role === 'corporate' && req.user.organizationId) {
    list = list.filter((t) => t.corporateId === req.user?.organizationId);
  } else if (req.user?.role === 'ngo' && req.user.organizationId) {
    list = list.filter((t) => t.ngoId === req.user?.organizationId);
  } else if (!req.user) {
    list = [];
  }
  list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ success: true, count: list.length, transactions: list });
});

export default router;
