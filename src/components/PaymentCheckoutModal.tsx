import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  ShieldCheck,
  Building2,
  CheckCircle2,
  Lock,
  CreditCard,
  Landmark,
  ArrowRight,
  Copy,
  Check,
  AlertCircle,
  Printer,
  Download,
  Wallet,
  Search,
  Trash2,
  RotateCcw
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Project, Pledge, PaymentReceipt, PaymentMethodType, PaymentFrequency } from '../types';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { resolveMediaUrl } from '../utils/media';
import {
  formatINR,
  formatCompactINR,
  numberToIndianWords,
  isValidPan,
  isValidCardLuhn,
  downloadReceiptFile
} from '../utils/format';

const MIN_PAYMENT_AMOUNT = 100000; // ₹1 Lakh
const MAX_PAYMENT_AMOUNT = 100000000; // ₹10 Crore

interface PaymentCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  pledge?: Pledge | null;
  defaultAmount?: number;
  availableBudget?: number;
  onPaymentSuccess?: (receipt: PaymentReceipt, updatedProject?: { id: string; raisedAmount: number; targetBudget: number; status: string }) => void;
}

interface SavedCard {
  id: string;
  last4: string;
  brand: 'visa' | 'mastercard' | 'rupay' | 'amex';
  holder: string;
  expiry: string;
  maskedNumber: string;
}

const SAVED_CARDS_KEY = 'csr_connect_saved_cards_v1';

const POPULAR_BANKS = [
  { id: 'HDFC', name: 'HDFC Bank', code: 'HDFC0000053', badge: 'HB', tone: 'bg-blue-900 text-white' },
  { id: 'ICICI', name: 'ICICI Bank', code: 'ICIC0000104', badge: 'IC', tone: 'bg-amber-700 text-white' },
  { id: 'SBI', name: 'State Bank of India', code: 'SBIN0000691', badge: 'SB', tone: 'bg-sky-700 text-white' },
  { id: 'AXIS', name: 'Axis Bank', code: 'UTIB0000004', badge: 'AX', tone: 'bg-rose-900 text-white' },
  { id: 'KOTAK', name: 'Kotak Mahindra', code: 'KKBK0000958', badge: 'KM', tone: 'bg-red-700 text-white' },
  { id: 'PNB', name: 'Punjab National Bank', code: 'PUNB0000100', badge: 'PN', tone: 'bg-yellow-700 text-white' }
];

const ALL_BANKS = [
  'HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra Bank',
  'Bank of Baroda', 'Punjab National Bank', 'Canara Bank', 'Union Bank of India',
  'IndusInd Bank', 'Federal Bank', 'Yes Bank', 'IDFC FIRST Bank', 'Indian Bank',
  'Central Bank of India', 'Standard Chartered Bank', 'Citibank India', 'HSBC India'
];

function detectCardBrand(digits: string): 'visa' | 'mastercard' | 'rupay' | 'amex' {
  if (digits.startsWith('34') || digits.startsWith('37')) return 'amex';
  if (digits.startsWith('5') || /^2[2-7]/.test(digits)) return 'mastercard';
  if (digits.startsWith('6') || digits.startsWith('81') || digits.startsWith('82')) return 'rupay';
  return 'visa';
}

function loadSavedCards(): SavedCard[] {
  try {
    const raw = localStorage.getItem(SAVED_CARDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const PaymentCheckoutModal: React.FC<PaymentCheckoutModalProps> = ({
  isOpen,
  onClose,
  project,
  pledge,
  defaultAmount,
  availableBudget,
  onPaymentSuccess
}) => {
  const { user, organization } = useAuth();
  const { success: toastSuccess, error: toastError, info: toastInfo } = useToast();

  const isCorporate = user?.role === 'corporate';
  const isPledgeDisbursement = !!pledge;
  const effectiveWalletBalance =
    typeof availableBudget === 'number'
      ? Math.max(0, availableBudget)
      : Math.max(0, organization?.annualCsrBudget ?? 20000000);

  // Core checkout state
  const [baseAmount, setBaseAmount] = useState<number>(pledge?.amount || defaultAmount || 500000);
  const [trancheRatio, setTrancheRatio] = useState<1 | 0.5 | 0.25>(1);
  const [frequency, setFrequency] = useState<PaymentFrequency>('one_time');
  const [csrCycle, setCsrCycle] = useState<string>(pledge?.csrCycle || 'FY 2025-26');
  const [notes, setNotes] = useState<string>(pledge?.corporateNotes || '');

  // Contributor details
  const [donorName, setDonorName] = useState<string>('');
  const [donorEmail, setDonorEmail] = useState<string>('');
  const [donorPan, setDonorPan] = useState<string>('');
  const [donorGstin, setDonorGstin] = useState<string>('');
  const [showDonorEdit, setShowDonorEdit] = useState(false);

  // Payment channel (high-value corporate channels only: no UPI QR)
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType>(isCorporate ? 'csr_wallet' : 'netbanking');

  // Card state
  const [cardNumber, setCardNumber] = useState('4532 0151 1283 0366'); // Luhn-valid test Visa
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('09/29');
  const [cardCvv, setCardCvv] = useState('842');
  const [cardType, setCardType] = useState<'visa' | 'mastercard' | 'rupay' | 'amex'>('visa');
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [saveCard, setSaveCard] = useState(true);
  const [savedCards, setSavedCards] = useState<SavedCard[]>(() => loadSavedCards());

  // Net Banking state
  const [bankSegment, setBankSegment] = useState<'corporate' | 'retail'>('corporate');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [bankSearch, setBankSearch] = useState('');

  // Escrow RTGS/NEFT state
  const [utrNumber, setUtrNumber] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // CSR Wallet state
  const [walletPin, setWalletPin] = useState('');

  // Overlays & processing
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState(0);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpResendTimer, setOtpResendTimer] = useState(30);

  const [showNetbankingModal, setShowNetbankingModal] = useState(false);
  const [netbankingCorpId, setNetbankingCorpId] = useState('CORP904128');
  const [netbankingUserId, setNetbankingUserId] = useState('csr_treasury');
  const [netbankingOtp, setNetbankingOtp] = useState('714829');

  // Result state
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Reset all state cleanly whenever modal opens for a new project/pledge/user
  useEffect(() => {
    if (!isOpen) return;
    const defaultDonor =
      organization?.name || user?.fullName || (isCorporate ? 'Corporate CSR Desk' : 'CSR Contributor');
    const rawAmount = pledge?.amount || defaultAmount || 500000;
    const resolvedAmount = pledge?.amount
      ? pledge.amount
      : Math.min(MAX_PAYMENT_AMOUNT, Math.max(MIN_PAYMENT_AMOUNT, rawAmount));

    setBaseAmount(resolvedAmount);
    setTrancheRatio(1);
    setFrequency('one_time');
    setCsrCycle(pledge?.csrCycle || 'FY 2025-26');
    setNotes(pledge?.corporateNotes || '');

    setDonorName(defaultDonor);
    setDonorEmail(user?.email || '');
    setDonorPan(organization?.panNumber || (isCorporate ? 'AAACT2020K' : ''));
    setDonorGstin(isCorporate ? '27AAACT2020K1Z5' : '');
    setShowDonorEdit(false);

    setSelectedMethod(isCorporate ? 'csr_wallet' : 'netbanking');

    setCardHolder(defaultDonor.toUpperCase());
    setIsCardFlipped(false);
    setSavedCards(loadSavedCards());

    setBankSegment(isCorporate ? 'corporate' : 'retail');
    setBankSearch('');
    setSelectedBank('HDFC Bank');

    setUtrNumber('');
    setWalletPin('');
    setNetbankingUserId(user?.email ? user.email.split('@')[0] : 'csr_treasury');

    setIsProcessing(false);
    setProcessingStage(0);
    setShowOtpModal(false);
    setOtpCode('');
    setOtpError(null);
    setShowNetbankingModal(false);
    setReceipt(null);
    setPaymentError(null);
  }, [isOpen, project.id, pledge?.id, defaultAmount, user?.id, organization?.name, organization?.panNumber, isCorporate]);

  const payableAmount = useMemo(() => {
    if (isPledgeDisbursement) return Math.round(pledge?.amount || baseAmount);
    return Math.round(baseAmount * trancheRatio);
  }, [baseAmount, trancheRatio, isPledgeDisbursement, pledge?.amount]);

  const trancheLabel = useMemo(() => {
    if (isPledgeDisbursement) return 'Approved Pledge Disbursement (100%)';
    if (trancheRatio === 0.5) return 'Initial Tranche (50% of Commitment)';
    if (trancheRatio === 0.25) return 'Milestone Advance (25% of Commitment)';
    return 'Full Grant Contribution (100%)';
  }, [isPledgeDisbursement, trancheRatio]);

  const taxBenefit80G = Math.round(payableAmount * 0.5);

  const filteredBanks = useMemo(() => {
    const q = bankSearch.trim().toLowerCase();
    if (!q) return ALL_BANKS;
    return ALL_BANKS.filter((b) => b.toLowerCase().includes(q));
  }, [bankSearch]);

  // OTP resend countdown
  useEffect(() => {
    if (!showOtpModal) return;
    setOtpResendTimer(30);
    const timer = setInterval(() => {
      setOtpResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [showOtpModal]);

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
    setCardType(detectCardBrand(digits));
    const parts = digits.match(/.{1,4}/g);
    setCardNumber(parts ? parts.join(' ') : digits);
    setPaymentError(null);
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (val.length >= 2) val = `${val.slice(0, 2)}/${val.slice(2)}`;
    setCardExpiry(val);
    setPaymentError(null);
  };

  const handleCopy = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toastInfo('Copied', `${label} copied to clipboard.`);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      toastError('Copy failed', 'Please select and copy manually.');
    }
  };

  const validateContributorDetails = (): string | null => {
    if (!Number.isFinite(payableAmount) || payableAmount < MIN_PAYMENT_AMOUNT) {
      return 'Minimum CSR contribution amount is ₹1,00,000 (₹1 Lakh).';
    }
    if (payableAmount > MAX_PAYMENT_AMOUNT) {
      return 'Maximum single CSR transfer amount is ₹10,00,00,000 (₹10 Crore).';
    }
    if (!donorName.trim()) {
      return 'Please enter Contributor / Entity Name.';
    }
    if (donorPan.trim() && !isValidPan(donorPan)) {
      return 'Invalid PAN format. Expected format: ABCDE1234F.';
    }
    return null;
  };

  const saveCardLocally = (digits: string, holder: string, expiry: string, brand: SavedCard['brand']) => {
    const last4 = digits.slice(-4);
    const next: SavedCard[] = [
      {
        id: `card-${brand}-${last4}`,
        last4,
        brand,
        holder,
        expiry,
        maskedNumber: `•••• •••• •••• ${last4}`
      },
      ...savedCards.filter((c) => c.last4 !== last4 || c.brand !== brand)
    ].slice(0, 4);
    setSavedCards(next);
    try {
      localStorage.setItem(SAVED_CARDS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const removeSavedCard = (id: string) => {
    const next = savedCards.filter((c) => c.id !== id);
    setSavedCards(next);
    try {
      localStorage.setItem(SAVED_CARDS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const executePayment = async (details: Record<string, any>) => {
    const validationError = validateContributorDetails();
    if (validationError) {
      setPaymentError(validationError);
      setShowDonorEdit(true);
      return;
    }

    setIsProcessing(true);
    setPaymentError(null);
    setProcessingStage(1);

    try {
      await new Promise((r) => setTimeout(r, 500));
      setProcessingStage(2);
      await new Promise((r) => setTimeout(r, 550));
      setProcessingStage(3);
      await new Promise((r) => setTimeout(r, 450));

      const res = await api.payments.checkout({
        projectId: project.id,
        amount: payableAmount,
        paymentMethod: selectedMethod,
        paymentDetails: details,
        donorName: donorName.trim(),
        donorEmail: donorEmail.trim(),
        donorPan: donorPan.trim().toUpperCase(),
        donorGstin: donorGstin.trim().toUpperCase() || undefined,
        donorType: isCorporate ? 'corporate' : 'individual',
        pledgeId: pledge?.id,
        corporateNotes: notes.trim() || undefined,
        csrCycle,
        trancheLabel,
        frequency
      });

      setReceipt(res.receipt);
      setIsProcessing(false);
      setShowOtpModal(false);
      setShowNetbankingModal(false);
      toastSuccess('Payment Executed', `Receipt ${res.receipt.receiptNumber} generated with 80G certificate.`);

      try {
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      } catch {
        // ignore
      }

      if (onPaymentSuccess) {
        onPaymentSuccess(res.receipt, res.project);
      }
    } catch (err: any) {
      setIsProcessing(false);
      setShowOtpModal(false);
      setShowNetbankingModal(false);
      setPaymentError(err.message || 'Payment authorization failed. Please review your details.');
      toastError('Payment Failed', err.message || 'Could not process escrow transfer.');
    }
  };

  // Channel handlers

  const handleCardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);
    const digits = cardNumber.replace(/\D/g, '');
    if (!isValidCardLuhn(digits)) {
      setPaymentError('Card number failed validation check. Enter a valid card or use the prefilled test Visa.');
      return;
    }
    const expiryMatch = cardExpiry.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
    if (!expiryMatch) {
      setPaymentError('Enter card expiry in MM/YY format.');
      return;
    }
    if (cardCvv.length < 3) {
      setPaymentError('Enter the 3 or 4 digit security CVV.');
      return;
    }
    if (!cardHolder.trim()) {
      setPaymentError('Enter the cardholder or corporate entity name.');
      return;
    }
    setOtpCode('');
    setOtpError(null);
    setShowOtpModal(true);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.trim().length < 4) {
      setOtpError('Enter the 6-digit OTP to authorize this transaction.');
      return;
    }
    const digits = cardNumber.replace(/\D/g, '');
    if (saveCard) {
      saveCardLocally(digits, cardHolder.trim().toUpperCase(), cardExpiry, cardType);
    }
    executePayment({
      cardLast4: digits.slice(-4),
      cardBrand: cardType.toUpperCase(),
      cardHolder: cardHolder.trim().toUpperCase(),
      authCode: `AUTH-3DS-${otpCode.trim()}`
    });
  };

  const handleNetbankingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executePayment({
      bankName: selectedBank,
      segment: bankSegment,
      corporateId: bankSegment === 'corporate' ? netbankingCorpId : undefined,
      userId: netbankingUserId,
      authCode: `NET-${Date.now().toString().slice(-6)}`
    });
  };

  const handleEscrowSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);
    if (utrNumber.trim().length < 8) {
      setPaymentError('Enter a valid 12–22 character UTR / RTGS reference number.');
      return;
    }
    executePayment({
      utrNumber: utrNumber.trim().toUpperCase(),
      bankName: 'ICICI Bank Escrow Corporate Account',
      transferType: 'RTGS_NEFT_ESCROW'
    });
  };

  const handleWalletSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);
    if (payableAmount > effectiveWalletBalance) {
      setPaymentError(`Amount exceeds available CSR Treasury Wallet balance (${formatINR(effectiveWalletBalance)}). Reduce the amount or select another payment channel.`);
      return;
    }
    if (walletPin.trim().length < 4) {
      setPaymentError('Enter your 4-digit CSR Treasury Authorization PIN (e.g. 2025).');
      return;
    }
    executePayment({
      walletSource: organization?.name || 'Corporate CSR Treasury',
      remainingBefore: effectiveWalletBalance,
      authCode: `TRSY-${Date.now().toString().slice(-6)}`
    });
  };

  if (!isOpen) return null;

  const virtualEscrowAccount = `CSRESC${project.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10).toUpperCase()}`;
  const cardDigits = cardNumber.replace(/\D/g, '');
  const isCardValid = cardDigits.length >= 13 && isValidCardLuhn(cardDigits);

  const methodTabs: Array<{ id: PaymentMethodType; label: string; sub: string; icon: React.ReactNode }> = [
    ...(isCorporate
      ? [{ id: 'csr_wallet' as PaymentMethodType, label: 'CSR Wallet', sub: formatCompactINR(effectiveWalletBalance), icon: <Wallet className="w-4 h-4" /> }]
      : []),
    { id: 'netbanking', label: 'Net Banking', sub: '18+ Banks', icon: <Landmark className="w-4 h-4" /> },
    { id: 'bank_transfer', label: 'RTGS / Escrow', sub: 'Virtual A/C', icon: <Building2 className="w-4 h-4" /> },
    { id: 'card', label: 'Card', sub: '3DS Secure', icon: <CreditCard className="w-4 h-4" /> }
  ];

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
        <div className="csr-modal-enter bg-white rounded-3xl border border-stone-200 shadow-2xl w-full max-w-5xl overflow-hidden my-auto">
          {/* Header */}
          <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/80">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-stone-900 text-base sm:text-lg truncate">
                    {isPledgeDisbursement ? 'Disburse CSR Tranche' : 'CSR Escrow Checkout'}
                  </h3>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 whitespace-nowrap">
                    Escrow Verified
                  </span>
                </div>
                <p className="text-xs text-stone-500 truncate">
                  Section 135 Mandate · Zero Gateway Fee · Automated Section 80G Receipt
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-stone-400 hover:text-stone-800 hover:bg-stone-100 rounded-xl transition-colors shrink-0"
              aria-label="Close checkout"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {receipt ? (
            /* ================= SUCCESS RECEIPT VIEW ================= */
            <div className="p-6 sm:p-8 space-y-6 max-h-[85vh] overflow-y-auto">
              <div className="text-center space-y-1.5">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-stone-900 tracking-tight">Grant Disbursed Successfully</h2>
                <p className="text-sm text-stone-600 max-w-lg mx-auto">
                  <span className="font-semibold text-stone-900 tabular-nums">{formatINR(receipt.amount)}</span> transferred into project escrow with Section 80G endorsement.
                </p>
              </div>

              <div className="csr-printable border border-emerald-700/25 rounded-2xl p-6 sm:p-7 bg-gradient-to-b from-stone-50/70 via-white to-stone-50/70 space-y-5 relative overflow-hidden text-xs text-stone-700">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-stone-200">
                  <div>
                    <div className="flex items-center gap-2 font-bold text-stone-900 text-sm">
                      <Building2 className="w-4 h-4 text-emerald-800" />
                      <span>CSR Connect · Statutory Grant Receipt</span>
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Section 135 Escrow &amp; Income Tax Section 80G(5)(vi) Statement
                    </p>
                  </div>
                  <div className="sm:text-right space-y-0.5 tabular-nums">
                    <div className="flex sm:justify-end items-center gap-1.5 font-mono font-bold text-emerald-900">
                      <span>{receipt.receiptNumber}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(receipt.receiptNumber, 'rcpt', 'Receipt number')}
                        className="p-1 rounded hover:bg-emerald-50 text-emerald-700 print:hidden"
                        title="Copy Receipt Number"
                      >
                        {copiedKey === 'rcpt' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <div className="text-[11px] text-stone-500 font-mono">Txn: {receipt.transactionId}</div>
                    <div className="text-[11px] text-stone-500">
                      {new Date(receipt.date).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-white border border-stone-200/80 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Contributor Entity</span>
                    <div className="font-bold text-stone-900 text-sm">{receipt.donorName}</div>
                    <div>PAN: <span className="font-mono font-semibold text-stone-800">{receipt.donorPan || 'Not Provided'}</span></div>
                    {receipt.donorGstin && (
                      <div>GSTIN: <span className="font-mono font-semibold text-stone-800">{receipt.donorGstin}</span></div>
                    )}
                    {receipt.corporateCin && (
                      <div>CIN: <span className="font-mono text-stone-700">{receipt.corporateCin}</span></div>
                    )}
                  </div>

                  <div className="p-4 rounded-xl bg-white border border-stone-200/80 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Implementing Partner</span>
                    <div className="font-bold text-stone-900 text-sm">{receipt.ngoName}</div>
                    <div>Darpan ID: <span className="font-mono font-semibold text-stone-800">{receipt.ngoDarpanId || 'Verified'}</span></div>
                    <div>Form CSR-1: <span className="font-mono font-semibold text-stone-800">{receipt.ngoCsr1Number || 'CSR00019284'}</span></div>
                    <div>80G Approval: <span className="font-mono font-semibold text-emerald-800">{receipt.section80gNumber}</span></div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white border border-stone-200/80 space-y-2.5">
                  <div className="flex flex-col sm:flex-row justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Target CSR Initiative</span>
                      <div className="font-bold text-stone-900 text-sm mt-0.5">{receipt.projectTitle}</div>
                      <div className="text-[11px] text-stone-500">
                        {receipt.scheduleItem} · {receipt.categoryName} · {receipt.csrCycle || 'FY 2025-26'}
                      </div>
                      {receipt.trancheLabel && (
                        <div className="text-[11px] text-emerald-800 font-medium mt-0.5">{receipt.trancheLabel}</div>
                      )}
                    </div>
                    <div className="sm:text-right">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Channel &amp; Reference</span>
                      <div className="font-bold text-stone-800 uppercase mt-0.5">
                        {receipt.paymentMethod === 'csr_wallet' ? 'CSR Treasury Wallet' : receipt.paymentMethod.replace('_', ' ')}
                      </div>
                      <div className="text-[11px] font-mono text-stone-500">{receipt.paymentRef}</div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-stone-900 text-sm">Total Grant Disbursed</div>
                      <div className="text-[11px] text-stone-500 italic">{receipt.amountInWords}</div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="font-bold text-emerald-800 text-2xl font-mono">{formatINR(receipt.amount)}</div>
                      <div className="text-[11px] text-emerald-700 font-medium">
                        Est. 80G Deduction (50%): {formatINR(receipt.taxBenefit80G)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-stone-200 text-[11px] text-stone-500">
                  <div>
                    <span className="font-semibold text-stone-800">Digital Verification Hash:</span>{' '}
                    <span className="font-mono">{receipt.authCode}</span>
                  </div>
                  <div className="sm:text-right">
                    <span className="font-semibold text-emerald-900">Digitally Certified</span> · CSR Escrow Accounts Desk
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      downloadReceiptFile(receipt);
                      toastSuccess('Receipt Downloaded', `${receipt.receiptNumber}.html saved.`);
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold bg-stone-900 hover:bg-stone-800 text-white transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download 80G Receipt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print / PDF</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>Done</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            /* ================= CHECKOUT FORM ================= */
            <div className="grid grid-cols-1 lg:grid-cols-12 max-h-[85vh] overflow-y-auto">
              {/* Left Summary Column */}
              <div className="lg:col-span-5 bg-stone-50/90 p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-stone-200 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  {/* Project card */}
                  <div className="p-3.5 rounded-2xl bg-white border border-stone-200 flex items-center gap-3">
                    <img
                      src={resolveMediaUrl(project.coverImage, project.categoryId)}
                      alt={project.title}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-xl object-cover border border-stone-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-emerald-700 truncate">
                        {project.categoryName || 'Schedule VII CSR'}
                      </p>
                      <h4 className="font-bold text-stone-900 text-xs sm:text-sm line-clamp-1">{project.title}</h4>
                      <p className="text-[11px] text-stone-500 truncate">{project.ngoName}</p>
                    </div>
                  </div>

                  {/* Amount & Tranche */}
                  {!isPledgeDisbursement ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-stone-800">Grant Amount (INR)</label>
                        <span className="text-[11px] text-stone-500 tabular-nums">
                          Goal {formatCompactINR(project.targetBudget)}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[100000, 500000, 1000000, 5000000, 10000000, 50000000].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => { setBaseAmount(preset); setPaymentError(null); }}
                            className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors tabular-nums ${
                              baseAmount === preset
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300'
                            }`}
                          >
                            {formatCompactINR(preset)}
                          </button>
                        ))}
                      </div>
                      <div className="space-y-1">
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-stone-500 font-bold text-sm">₹</span>
                          <input
                            type="number"
                            min={MIN_PAYMENT_AMOUNT}
                            max={MAX_PAYMENT_AMOUNT}
                            step={50000}
                            value={baseAmount}
                            onChange={(e) => { setBaseAmount(Math.max(0, Number(e.target.value))); setPaymentError(null); }}
                            className="w-full pl-8 pr-4 py-2 bg-white border border-stone-300 rounded-xl text-sm font-bold text-stone-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-stone-500 px-1 tabular-nums">
                          <span>Min: ₹1 Lakh</span>
                          <span>Max: ₹10 Crore</span>
                        </div>
                      </div>

                      {/* Tranche split + Frequency */}
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        {([
                          { r: 1 as const, label: '100% Full' },
                          { r: 0.5 as const, label: '50% Tranche' },
                          { r: 0.25 as const, label: '25% Advance' }
                        ]).map((opt) => {
                          const belowMin = Math.round(baseAmount * opt.r) < MIN_PAYMENT_AMOUNT;
                          return (
                            <button
                              key={opt.r}
                              type="button"
                              disabled={belowMin}
                              onClick={() => { setTrancheRatio(opt.r); setPaymentError(null); }}
                              title={belowMin ? 'Tranche amount would be below ₹1 Lakh minimum' : undefined}
                              className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold border transition-colors whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
                                trancheRatio === opt.r
                                  ? 'bg-stone-900 text-white border-stone-900'
                                  : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] font-medium text-stone-600">Frequency</span>
                        <select
                          value={frequency}
                          onChange={(e) => setFrequency(e.target.value as PaymentFrequency)}
                          className="px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-[11px] font-medium text-stone-800"
                        >
                          <option value="one_time">One-Time Grant</option>
                          <option value="quarterly">Quarterly Schedule</option>
                          <option value="monthly">Monthly Schedule</option>
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                        Approved Pledge Disbursement
                      </span>
                      <div className="text-xl font-bold text-blue-950 font-mono tabular-nums">
                        {formatINR(payableAmount)}
                      </div>
                      <p className="text-[11px] text-blue-800">
                        {pledge?.csrCycle || 'FY 2025-26'} · Settling approved commitment (counted once in project total).
                      </p>
                    </div>
                  )}

                  {/* Words & Breakdown */}
                  <div className="p-3 rounded-xl bg-white border border-stone-200/80 space-y-2 text-xs">
                    <div className="flex justify-between text-stone-600">
                      <span>Payable Today</span>
                      <span className="font-bold text-stone-900 tabular-nums">{formatINR(payableAmount)}</span>
                    </div>
                    <div className="flex justify-between text-emerald-700">
                      <span>Escrow &amp; Gateway Fee</span>
                      <span className="font-semibold">₹0 (Waived)</span>
                    </div>
                    <div className="flex justify-between text-emerald-700">
                      <span>Est. 80G Tax Deduction (50%)</span>
                      <span className="font-semibold tabular-nums">{formatINR(taxBenefit80G)}</span>
                    </div>
                    <div className="pt-2 border-t border-stone-100 text-[11px] text-stone-500 italic">
                      {numberToIndianWords(payableAmount)}
                    </div>
                  </div>

                  {/* Contributor Details (compact toggle) */}
                  <div className="p-3 rounded-xl bg-white border border-stone-200/80 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-stone-800">80G Receipt Details</span>
                      <button
                        type="button"
                        onClick={() => setShowDonorEdit((v) => !v)}
                        className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800"
                      >
                        {showDonorEdit ? 'Done' : 'Edit'}
                      </button>
                    </div>
                    {!showDonorEdit ? (
                      <p className="text-[11px] text-stone-600 leading-relaxed">
                        {donorName || 'Contributor'} · PAN: <span className="font-mono font-semibold">{donorPan || 'Optional'}</span>
                        {donorGstin ? ` · GSTIN: ${donorGstin}` : ''} · {csrCycle}
                      </p>
                    ) : (
                      <div className="space-y-2 pt-1">
                        <input
                          type="text"
                          value={donorName}
                          onChange={(e) => setDonorName(e.target.value)}
                          placeholder="Entity / Donor Full Name"
                          className="w-full px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs"
                        />
                        <input
                          type="email"
                          value={donorEmail}
                          onChange={(e) => setDonorEmail(e.target.value)}
                          placeholder="Receipt Email"
                          className="w-full px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            maxLength={10}
                            value={donorPan}
                            onChange={(e) => setDonorPan(e.target.value.toUpperCase())}
                            placeholder="PAN (ABCDE1234F)"
                            className="w-full px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs font-mono uppercase"
                          />
                          <input
                            type="text"
                            maxLength={15}
                            value={donorGstin}
                            onChange={(e) => setDonorGstin(e.target.value.toUpperCase())}
                            placeholder="GSTIN (Optional)"
                            className="w-full px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs font-mono uppercase"
                          />
                        </div>
                        <select
                          value={csrCycle}
                          onChange={(e) => setCsrCycle(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs bg-white"
                        >
                          <option value="FY 2024-25">FY 2024-25</option>
                          <option value="FY 2025-26">FY 2025-26</option>
                          <option value="FY 2026-27">FY 2026-27</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2 text-[11px] text-stone-500 pt-2 border-t border-stone-200">
                  <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                  <span>256-bit TLS encrypted sandbox checkout. No real funds are debited.</span>
                </div>
              </div>

              {/* Right Payment Channel Column */}
              <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col gap-5">
                {/* Method tabs */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-stone-800">Payment Method</label>
                    <span className="text-[11px] text-stone-500">High-value corporate escrow rails</span>
                  </div>
                  <div className={`grid gap-2 ${isCorporate ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
                    {methodTabs.map((tab) => {
                      const active = selectedMethod === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => { setSelectedMethod(tab.id); setPaymentError(null); }}
                          className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center gap-0.5 ${
                            active
                              ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950 font-semibold'
                              : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                          }`}
                        >
                          <span className={active ? 'text-emerald-700' : 'text-stone-500'}>{tab.icon}</span>
                          <span className="text-[11px] whitespace-nowrap">{tab.label}</span>
                          <span className="text-[10px] text-stone-400 tabular-nums whitespace-nowrap">{tab.sub}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {paymentError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{paymentError}</span>
                  </div>
                )}

                {/* Channel Content */}
                <div className="flex-1">
                  {/* CSR TREASURY WALLET */}
                  {selectedMethod === 'csr_wallet' && isCorporate && (
                    <form onSubmit={handleWalletSubmit} className="space-y-4">
                      <div className="rounded-2xl p-5 bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[11px] uppercase tracking-wider text-emerald-200 font-semibold">
                              Corporate CSR Treasury
                            </p>
                            <h4 className="text-base font-bold mt-0.5">{organization?.name || 'Corporate Account'}</h4>
                          </div>
                          <Wallet className="w-6 h-6 text-emerald-200" />
                        </div>
                        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/15">
                          <div>
                            <span className="text-[11px] text-emerald-200 block">Available Balance</span>
                            <span className="text-xl font-bold font-mono tabular-nums">
                              {formatINR(effectiveWalletBalance)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] text-emerald-200 block">After Disbursement</span>
                            <span className="text-xl font-bold font-mono tabular-nums">
                              {formatINR(Math.max(0, effectiveWalletBalance - payableAmount))}
                            </span>
                          </div>
                        </div>
                      </div>

                      {payableAmount > effectiveWalletBalance && (
                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                          Selected amount exceeds remaining budget. Switch to a smaller tranche or pay via RTGS / Card.
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-stone-700">
                          Treasury Authorization PIN (Demo: 2025)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="password"
                            maxLength={6}
                            value={walletPin}
                            onChange={(e) => setWalletPin(e.target.value.replace(/\D/g, ''))}
                            placeholder="••••"
                            className="flex-1 px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-600"
                          />
                          <button
                            type="button"
                            onClick={() => setWalletPin('2025')}
                            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 whitespace-nowrap"
                          >
                            Auto-fill PIN
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isProcessing || payableAmount > effectiveWalletBalance}
                        className="w-full py-3 rounded-xl text-sm font-bold bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white transition-colors flex items-center justify-center gap-2"
                      >
                        <Lock className="w-4 h-4" />
                        <span>Authorize {formatINR(payableAmount)} from CSR Wallet</span>
                      </button>
                    </form>
                  )}

                  {/* CORPORATE / PERSONAL CARD with 3D Flip */}
                  {selectedMethod === 'card' && (
                    <form onSubmit={handleCardSubmit} className="space-y-4">
                      {/* Saved cards */}
                      {savedCards.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-semibold text-stone-500">Saved:</span>
                          {savedCards.map((sc) => (
                            <div
                              key={sc.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-stone-200 bg-stone-50 text-[11px]"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setCardType(sc.brand);
                                  setCardHolder(sc.holder);
                                  setCardExpiry(sc.expiry);
                                  setCardNumber(`4532 0151 1283 ${sc.last4}`);
                                  toastInfo('Card Loaded', `Loaded ${sc.brand.toUpperCase()} ending in ${sc.last4}.`);
                                }}
                                className="font-mono font-semibold text-stone-800 hover:text-emerald-700"
                              >
                                {sc.brand.toUpperCase()} ••{sc.last4}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeSavedCard(sc.id)}
                                className="text-stone-400 hover:text-rose-600"
                                title="Remove saved card"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* 3D Flip Card Preview */}
                      <div className="csr-card-scene h-44 w-full">
                        <div className={`csr-card-inner ${isCardFlipped ? 'is-flipped' : ''}`}>
                          {/* Front */}
                          <div className="csr-card-face rounded-2xl bg-gradient-to-tr from-stone-900 via-slate-800 to-emerald-950 text-white p-5 border border-stone-700 shadow-lg flex flex-col justify-between">
                            <div className="flex justify-between items-start">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-6 bg-amber-400/90 rounded-md border border-amber-300/60" />
                                <span className="text-[10px] uppercase tracking-widest text-stone-300 font-semibold">
                                  Corporate Commercial
                                </span>
                              </div>
                              <span className="font-mono font-bold text-sm uppercase text-emerald-400">
                                {cardType}
                              </span>
                            </div>
                            <div className="font-mono text-lg sm:text-xl tracking-widest font-bold tabular-nums">
                              {cardNumber || '•••• •••• •••• ••••'}
                            </div>
                            <div className="flex justify-between items-end text-xs">
                              <div className="min-w-0 pr-3">
                                <span className="text-[9px] uppercase text-stone-400 block">Cardholder</span>
                                <span className="font-semibold truncate block max-w-[200px]">
                                  {cardHolder || 'ENTITY NAME'}
                                </span>
                              </div>
                              <div className="shrink-0">
                                <span className="text-[9px] uppercase text-stone-400 block">Valid Thru</span>
                                <span className="font-mono font-semibold">{cardExpiry || 'MM/YY'}</span>
                              </div>
                            </div>
                          </div>

                          {/* Back */}
                          <div className="csr-card-face csr-card-back rounded-2xl bg-gradient-to-tr from-stone-900 via-stone-800 to-slate-900 text-white border border-stone-700 shadow-lg flex flex-col justify-between py-5">
                            <div className="h-9 bg-black/80 w-full" />
                            <div className="px-5 space-y-2">
                              <span className="text-[10px] uppercase text-stone-400 block">Security Code (CVV)</span>
                              <div className="bg-stone-100 text-stone-900 rounded-md px-3 py-1.5 text-right font-mono font-bold tracking-widest">
                                {cardCvv || '•••'}
                              </div>
                            </div>
                            <div className="px-5 flex items-center justify-between text-[10px] text-stone-400">
                              <span>Authorized 3D Secure Escrow Card</span>
                              <span className="uppercase font-mono">{cardType}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="sm:col-span-2">
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-stone-700 font-semibold">Card Number</label>
                            {cardDigits.length >= 13 && (
                              <span className={`text-[11px] font-semibold ${isCardValid ? 'text-emerald-700' : 'text-rose-600'}`}>
                                {isCardValid ? 'Valid number' : 'Invalid checksum'}
                              </span>
                            )}
                          </div>
                          <input
                            type="text"
                            value={cardNumber}
                            onChange={handleCardNumberChange}
                            placeholder="4532 0151 1283 0366"
                            className="w-full px-3 py-2 border border-stone-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-stone-700 font-semibold mb-1">Cardholder Name</label>
                          <input
                            type="text"
                            value={cardHolder}
                            onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                            className="w-full px-3 py-2 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                            required
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-stone-700 font-semibold mb-1">Expiry</label>
                            <input
                              type="text"
                              value={cardExpiry}
                              onChange={handleExpiryChange}
                              placeholder="MM/YY"
                              className="w-full px-3 py-2 border border-stone-300 rounded-xl font-mono text-center focus:outline-none focus:ring-2 focus:ring-emerald-600"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-stone-700 font-semibold mb-1">CVV</label>
                            <input
                              type="password"
                              maxLength={4}
                              value={cardCvv}
                              onFocus={() => setIsCardFlipped(true)}
                              onBlur={() => setIsCardFlipped(false)}
                              onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                              placeholder="•••"
                              className="w-full px-3 py-2 border border-stone-300 rounded-xl font-mono text-center focus:outline-none focus:ring-2 focus:ring-emerald-600"
                              required
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-xs text-stone-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={saveCard}
                            onChange={(e) => setSaveCard(e.target.checked)}
                            className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-600"
                          />
                          <span>Save card locally for quick CSR payouts</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setIsCardFlipped((f) => !f)}
                          className="text-[11px] font-semibold text-stone-500 hover:text-stone-800 inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Flip Card</span>
                        </button>
                      </div>

                      <button
                        type="submit"
                        disabled={isProcessing}
                        className="w-full py-3 rounded-xl text-sm font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors flex items-center justify-center gap-2"
                      >
                        <Lock className="w-4 h-4" />
                        <span>Proceed to 3DS OTP · {formatINR(payableAmount)}</span>
                      </button>
                    </form>
                  )}

                  {/* NET BANKING */}
                  {selectedMethod === 'netbanking' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex rounded-xl bg-stone-100 p-1 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() => setBankSegment('corporate')}
                            className={`px-3 py-1.5 rounded-lg transition-colors ${
                              bankSegment === 'corporate' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500'
                            }`}
                          >
                            Corporate
                          </button>
                          <button
                            type="button"
                            onClick={() => setBankSegment('retail')}
                            className={`px-3 py-1.5 rounded-lg transition-colors ${
                              bankSegment === 'retail' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500'
                            }`}
                          >
                            Retail
                          </button>
                        </div>

                        <div className="relative flex-1 max-w-[220px]">
                          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={bankSearch}
                            onChange={(e) => setBankSearch(e.target.value)}
                            placeholder="Search bank..."
                            className="w-full pl-8 pr-3 py-1.5 border border-stone-300 rounded-xl text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {POPULAR_BANKS.map((bank) => (
                          <button
                            key={bank.id}
                            type="button"
                            onClick={() => setSelectedBank(bank.name)}
                            className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                              selectedBank === bank.name
                                ? 'border-emerald-600 bg-emerald-50/70'
                                : 'border-stone-200 bg-white hover:border-stone-300'
                            }`}
                          >
                            <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${bank.tone}`}>
                              {bank.badge}
                            </span>
                            <span className="text-xs font-semibold text-stone-900 leading-tight">{bank.name}</span>
                          </button>
                        ))}
                      </div>

                      <select
                        value={selectedBank}
                        onChange={(e) => setSelectedBank(e.target.value)}
                        className="w-full px-3 py-2.5 border border-stone-300 rounded-xl text-xs bg-white text-stone-900"
                      >
                        {filteredBanks.length === 0 ? (
                          <option value={selectedBank}>No match — {selectedBank}</option>
                        ) : (
                          filteredBanks.map((b) => (
                            <option key={b} value={b}>{b}</option>
                          ))
                        )}
                      </select>

                      <button
                        type="button"
                        onClick={() => setShowNetbankingModal(true)}
                        disabled={isProcessing}
                        className="w-full py-3 rounded-xl text-sm font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors flex items-center justify-center gap-2"
                      >
                        <Landmark className="w-4 h-4" />
                        <span>Continue to {selectedBank} ({bankSegment === 'corporate' ? 'Corp' : 'Retail'})</span>
                      </button>
                    </div>
                  )}

                  {/* RTGS / NEFT / ESCROW */}
                  {selectedMethod === 'bank_transfer' && (
                    <form onSubmit={handleEscrowSubmit} className="space-y-4">
                      <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-2.5 text-xs">
                        <div className="font-bold text-amber-950">Dedicated Project Virtual Escrow Account</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="p-2.5 rounded-xl bg-white border border-amber-200/80 flex items-center justify-between">
                            <div>
                              <span className="text-[10px] uppercase text-stone-400 block">Account Number</span>
                              <span className="font-mono font-bold text-stone-900">{virtualEscrowAccount}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopy(virtualEscrowAccount, 'acc', 'Account number')}
                              className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-600"
                            >
                              {copiedKey === 'acc' ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                            </button>
                          </div>

                          <div className="p-2.5 rounded-xl bg-white border border-amber-200/80 flex items-center justify-between">
                            <div>
                              <span className="text-[10px] uppercase text-stone-400 block">IFSC Code</span>
                              <span className="font-mono font-bold text-stone-900">ICIC0000104</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopy('ICIC0000104', 'ifsc', 'IFSC code')}
                              className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-600"
                            >
                              {copiedKey === 'ifsc' ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                        <div className="text-[11px] text-amber-900">
                          Beneficiary: <strong>CSR Connect Escrow Trust</strong> · Branch: Mumbai Corporate HQ
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-stone-700">UTR / RTGS Reference Number</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={utrNumber}
                            onChange={(e) => { setUtrNumber(e.target.value.toUpperCase()); setPaymentError(null); }}
                            placeholder="e.g. ICICR520250228009481"
                            className="flex-1 px-3 py-2 border border-stone-300 rounded-xl text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-emerald-600"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setUtrNumber(`ICICR5${Date.now().toString().slice(-10)}`)}
                            className="px-3 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 whitespace-nowrap"
                          >
                            Test UTR
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isProcessing}
                        className="w-full py-3 rounded-xl text-sm font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors flex items-center justify-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Verify UTR &amp; Issue 80G Receipt</span>
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sibling Overlay: 3DS OTP Verification (never trapped inside transformed modal) */}
      {showOtpModal && (
        <div className="fixed inset-0 z-[60] bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="csr-modal-enter bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-stone-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <h4 className="font-bold text-sm">3D Secure Bank Verification</h4>
              </div>
              <button type="button" onClick={() => setShowOtpModal(false)} className="text-stone-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleVerifyOtp} className="p-6 space-y-4">
              <p className="text-xs text-stone-600 leading-relaxed">
                Enter the 6-digit OTP to authorize <strong className="text-stone-900">{formatINR(payableAmount)}</strong> on your{' '}
                <strong className="uppercase">{cardType}</strong> card ending in <strong className="font-mono">{cardDigits.slice(-4)}</strong>.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  autoFocus
                  value={otpCode}
                  onChange={(e) => { setOtpCode(e.target.value.replace(/\D/g, '')); setOtpError(null); }}
                  placeholder="6-digit OTP"
                  className="flex-1 px-3.5 py-2.5 border border-stone-300 rounded-xl font-mono text-center text-base tracking-[0.35em] focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <button
                  type="button"
                  onClick={() => { setOtpCode('482916'); setOtpError(null); }}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap"
                >
                  Auto-fill
                </button>
              </div>
              {otpError && <p className="text-xs text-rose-600">{otpError}</p>}
              <div className="flex items-center justify-between text-[11px] text-stone-500">
                <span>Demo OTP code: <strong className="font-mono text-stone-800">482916</strong></span>
                <button
                  type="button"
                  disabled={otpResendTimer > 0}
                  onClick={() => { setOtpResendTimer(30); toastInfo('OTP Resent', 'A fresh demo verification code was sent.'); }}
                  className="font-semibold text-emerald-700 disabled:text-stone-400"
                >
                  {otpResendTimer > 0 ? `Resend in ${otpResendTimer}s` : 'Resend OTP'}
                </button>
              </div>
              <button
                type="submit"
                disabled={isProcessing}
                className="w-full py-2.5 rounded-xl text-sm font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
              >
                Verify &amp; Pay {formatINR(payableAmount)}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Sibling Overlay: Net Banking Authorization Portal */}
      {showNetbankingModal && (
        <div className="fixed inset-0 z-[60] bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="csr-modal-enter bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Landmark className="w-4 h-4 text-emerald-400" />
                <h4 className="font-bold text-sm">{selectedBank} · Net Banking</h4>
              </div>
              <button type="button" onClick={() => setShowNetbankingModal(false)} className="text-stone-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleNetbankingSubmit} className="p-6 space-y-3.5 text-xs">
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between">
                <span className="text-stone-600">Escrow Transfer Amount</span>
                <span className="font-bold text-stone-900 font-mono text-sm tabular-nums">{formatINR(payableAmount)}</span>
              </div>
              {bankSegment === 'corporate' && (
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Corporate ID</label>
                  <input
                    type="text"
                    value={netbankingCorpId}
                    onChange={(e) => setNetbankingCorpId(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl font-mono"
                    required
                  />
                </div>
              )}
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Customer / User ID</label>
                <input
                  type="text"
                  value={netbankingUserId}
                  onChange={(e) => setNetbankingUserId(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl font-mono"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Authorizer Token / OTP</label>
                <input
                  type="text"
                  value={netbankingOtp}
                  onChange={(e) => setNetbankingOtp(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl font-mono"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={isProcessing}
                className="w-full py-2.5 rounded-xl text-sm font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
              >
                Authorize Escrow Debit
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Sibling Overlay: Processing Status */}
      {isProcessing && (
        <div className="fixed inset-0 z-[70] bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="csr-modal-enter bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-sm p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full border-4 border-emerald-600 border-t-transparent animate-spin mx-auto" />
            <div>
              <h4 className="font-bold text-stone-900 text-base">Securing Escrow Transfer</h4>
              <p className="text-xs text-stone-500 mt-1">
                {processingStage === 1
                  ? 'Validating statutory credentials & PAN...'
                  : processingStage === 2
                    ? 'Confirming authorization with escrow bank...'
                    : 'Generating Section 80G tax receipt...'}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
