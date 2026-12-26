import { PaymentReceipt } from '../types';

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function formatCompactINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (safe >= 10000000) return `₹${(safe / 10000000).toFixed(2)} Cr`;
  if (safe >= 100000) return `₹${(safe / 100000).toFixed(1)}L`;
  if (safe >= 1000) return `₹${(safe / 1000).toFixed(1)}K`;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function numberToIndianWords(input: number): string {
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

export function isValidPan(pan: string): boolean {
  if (!pan) return true; // optional field when blank
  return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan.trim().toUpperCase());
}

export function isValidUpiVpa(vpa: string): boolean {
  return /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(vpa.trim());
}

export function isValidCardLuhn(numberStr: string): boolean {
  const digits = numberStr.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = parseInt(digits.charAt(i), 10);
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function downloadReceiptFile(receipt: PaymentReceipt): void {
  const formattedDate = new Date(receipt.date).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const methodLabel =
    receipt.paymentMethod === 'csr_wallet'
      ? 'CSR Treasury Wallet'
      : receipt.paymentMethod.replace('_', ' ').toUpperCase();

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>CSR Receipt ${escapeHtml(receipt.receiptNumber)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f5f5f4; color: #1c1917; padding: 32px; margin: 0; }
  .sheet { max-width: 760px; margin: 0 auto; background: #fff; border: 1px solid #d6d3d1; border-radius: 14px; padding: 36px; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #e7e5e4; padding-bottom: 18px; margin-bottom: 22px; }
  h1 { margin: 0; font-size: 20px; color: #064e3b; }
  .sub { font-size: 12px; color: #57534e; margin-top: 4px; }
  .mono { font-family: ui-monospace, SFMono-Regular, monospace; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
  .box { border: 1px solid #e7e5e4; border-radius: 10px; padding: 14px; font-size: 12px; line-height: 1.6; }
  .label { font-size: 10px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #78716c; margin-bottom: 4px; }
  .amount { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #e7e5e4; padding-top: 14px; margin-top: 14px; font-size: 16px; font-weight: 700; }
  .amount-val { font-size: 22px; color: #047857; }
  .cert { background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 14px; font-size: 11px; color: #064e3b; margin-top: 18px; line-height: 1.6; }
  .foot { display: flex; justify-content: space-between; margin-top: 28px; padding-top: 16px; border-top: 1px solid #e7e5e4; font-size: 11px; color: #57534e; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="head">
      <div>
        <h1>CSR Connect · Statutory Grant Receipt</h1>
        <div class="sub">Section 135 Escrow &amp; Income Tax Section 80G Exemption Statement</div>
      </div>
      <div style="text-align:right; font-size:12px;">
        <div class="mono" style="font-weight:700; color:#065f46;">${escapeHtml(receipt.receiptNumber)}</div>
        <div class="mono sub">Txn: ${escapeHtml(receipt.transactionId)}</div>
        <div class="sub">${escapeHtml(formattedDate)} IST</div>
      </div>
    </div>
    <div class="grid">
      <div class="box">
        <div class="label">Contributor / Donor Entity</div>
        <div style="font-weight:700; font-size:13px;">${escapeHtml(receipt.donorName)}</div>
        <div>PAN: <strong class="mono">${escapeHtml(receipt.donorPan || 'Not Provided')}</strong></div>
        ${receipt.donorGstin ? `<div>GSTIN: <strong class="mono">${escapeHtml(receipt.donorGstin)}</strong></div>` : ''}
        ${receipt.corporateCin ? `<div>Corporate CIN: <span class="mono">${escapeHtml(receipt.corporateCin)}</span></div>` : ''}
      </div>
      <div class="box">
        <div class="label">Implementing Partner (NGO)</div>
        <div style="font-weight:700; font-size:13px;">${escapeHtml(receipt.ngoName)}</div>
        <div>NGO Darpan ID: <strong class="mono">${escapeHtml(receipt.ngoDarpanId || 'Verified')}</strong></div>
        <div>Form CSR-1: <strong class="mono">${escapeHtml(receipt.ngoCsr1Number || 'CSR00019284')}</strong></div>
        <div>80G Order: <strong class="mono">${escapeHtml(receipt.section80gNumber)}</strong></div>
      </div>
    </div>
    <div class="box">
      <div class="label">CSR Initiative &amp; Transfer Details</div>
      <div style="font-weight:700; font-size:14px;">${escapeHtml(receipt.projectTitle)}</div>
      <div class="sub">${escapeHtml(receipt.scheduleItem || 'Schedule VII')} · ${escapeHtml(receipt.categoryName || 'Social Impact')}</div>
      <div class="sub" style="margin-top:6px;">Payment Method: <strong>${escapeHtml(methodLabel)}</strong> · Ref: <span class="mono">${escapeHtml(receipt.paymentRef)}</span> · Auth: <span class="mono">${escapeHtml(receipt.authCode)}</span></div>
      ${receipt.trancheLabel ? `<div class="sub">Disbursement Tranche: <strong>${escapeHtml(receipt.trancheLabel)}</strong> (${escapeHtml(receipt.csrCycle || 'FY 2025-26')})</div>` : ''}
      <div class="amount">
        <span>Total CSR Grant Disbursed</span>
        <span class="amount-val mono">₹${receipt.amount.toLocaleString('en-IN')}</span>
      </div>
      <div class="sub" style="margin-top:4px;">In words: <em>${escapeHtml(receipt.amountInWords)}</em></div>
      <div class="sub" style="margin-top:4px;">Estimated 50% Section 80G Deduction Value: <strong class="mono">₹${receipt.taxBenefit80G.toLocaleString('en-IN')}</strong></div>
    </div>
    <div class="cert">
      <strong>Statutory Endorsement:</strong> Certified that this contribution qualifies for deduction under Section 80G(5)(vi) of the Income Tax Act, 1961 and is documented under Section 135 &amp; Schedule VII of the Companies Act, 2013. This is a digitally generated escrow receipt and does not require a physical signature.
    </div>
    <div class="foot">
      <div><strong>CSR Connect Portal</strong><br />Verification Hash: <span class="mono">${escapeHtml(receipt.authCode)}</span></div>
      <div style="text-align:right;"><em>Digitally Certified</em><br />CSR Escrow Accounts Desk</div>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${receipt.receiptNumber}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
