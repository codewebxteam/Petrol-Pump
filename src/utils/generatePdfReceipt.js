import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { Alert } from 'react-native';

/**
 * Generates a beautiful IOCL-branded HTML receipt from the daily entry data.
 * Used by expo-print to create a downloadable PDF.
 */
export const generatePdfHtml = (data) => {
  const {
    staffName = 'Staff',
    machineName = 'Machine',
    petrolNozzleId = 'N1',
    dieselNozzleId = 'N2',
    petrolOpening = '0.0000',
    petrolClosing = '0.0000',
    petrolTesting = 0,
    petrolNormalTesting = 0,
    petrolOfficialTesting = 0,
    petrolNetSold = 0,
    petrolRate = 0,
    petrolExpected = 0,
    dieselOpening = '0.0000',
    dieselClosing = '0.0000',
    dieselTesting = 0,
    dieselNormalTesting = 0,
    dieselOfficialTesting = 0,
    dieselNetSold = 0,
    dieselRate = 0,
    dieselExpected = 0,
    totalMobilAmount = 0,
    totalMobilQty = 0,
    mobilEntries = [],
    totalLitersSold = 0,
    totalExpectedAmount = 0,
    cashAmt = 0,
    cashNotesAmt = 0,
    coinsAmt = 0,
    digitalAmt = 0,
    digitalEntries = [],
    udhariAmt = 0,
    udhariBreakdown = [],
    expenseAmt = 0,
    expenseBreakdown = [],
    totalCollection = 0,
    shortageOrExcess = 0,
    udhariReturnTotal = 0,
    udhariReturnEntries = [],
    shiftNumber = 1,
    shiftLabel = '',
    entryDate = new Date()
  } = data;

  const dateStr = new Date(entryDate).toLocaleDateString('hi-IN', {
    year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
  });
  const timeStr = new Date(entryDate).toLocaleTimeString('hi-IN', {
    hour: '2-digit', minute: '2-digit'
  });
  const isShortage = shortageOrExcess < -0.01;
  const hasTesting = (parseFloat(petrolTesting) || 0) + (parseFloat(dieselTesting) || 0) > 0;
  const resolvedShiftNumber = hasTesting ? 1 : 2;
  const resolvedShiftLabel = resolvedShiftNumber === 1 ? 'Shift 1 (जांच तेल / Testing)' : 'Shift 2 (नो-टेस्टिंग)';

  const pOfficial = parseFloat(petrolOfficialTesting) || 0;
  const pNormal = parseFloat(petrolNormalTesting) || (parseFloat(petrolTesting) - pOfficial);
  const pTestingDetail = pOfficial > 0 
    ? `${petrolTesting} L (दैनिक: ${pNormal}L + ऑफिशियल: ${pOfficial}L - Tank 1 में वापस)`
    : `${petrolTesting} L (Tank 1 में वापस)`;

  const dOfficial = parseFloat(dieselOfficialTesting) || 0;
  const dNormal = parseFloat(dieselNormalTesting) || (parseFloat(dieselTesting) - dOfficial);
  const dTestingDetail = dOfficial > 0 
    ? `${dieselTesting} L (दैनिक: ${dNormal}L + ऑफिशियल: ${dOfficial}L - Tank 2 में वापस)`
    : `${dieselTesting} L (Tank 2 में वापस)`;

  // Digital entries HTML rows: Ensure Paytm, PhonePe, BOB Bank, ATM / POS are fully captured
  let resolvedDigitalEntries = Array.isArray(digitalEntries) ? [...digitalEntries] : [];
  if (resolvedDigitalEntries.length === 0) {
    if (data.paytmAmount && parseFloat(data.paytmAmount) > 0) {
      resolvedDigitalEntries.push({ name: 'Paytm (पेटीएम)', amount: data.paytmAmount });
    }
    if (data.phonePeAmount && parseFloat(data.phonePeAmount) > 0) {
      resolvedDigitalEntries.push({ name: 'PhonePe (फोनपे)', amount: data.phonePeAmount });
    }
    if (data.bobAmount && parseFloat(data.bobAmount) > 0) {
      resolvedDigitalEntries.push({ name: 'BOB Bank (बैंक ऑफ बड़ौदा)', amount: data.bobAmount });
    }
    const cardSum = (parseFloat(data.atmAmount) || 0) + (parseFloat(data.debitCardAmount) || 0) + (parseFloat(data.creditCardAmount) || 0);
    if (cardSum > 0) {
      resolvedDigitalEntries.push({ name: 'ATM / POS स्वाइप', amount: cardSum });
    }
    if (data.bharatPeAmount && parseFloat(data.bharatPeAmount) > 0) {
      resolvedDigitalEntries.push({ name: 'BharatPe UPI', amount: data.bharatPeAmount });
    }
  }

  const digitalRowsHtml = resolvedDigitalEntries
    .filter(e => parseFloat(e.amount) > 0)
    .map(e => `<tr><td style="padding:2.5px 6px;border-bottom:1px solid #eee;color:#555;">${e.name}</td><td style="padding:2.5px 6px;border-bottom:1px solid #eee;text-align:right;font-weight:600;">₹${parseFloat(e.amount).toFixed(0)}</td></tr>`)
    .join('');

  // Udhari entries HTML rows
  const udhariRowsHtml = (udhariBreakdown || [])
    .filter(e => (e.name || '').trim() && parseFloat(e.amount) > 0)
    .map(e => `<tr><td style="padding:2.5px 6px;border-bottom:1px solid #eee;color:#555;">${e.name}</td><td style="padding:2.5px 6px;border-bottom:1px solid #eee;text-align:right;font-weight:600;">₹${parseFloat(e.amount).toFixed(0)}</td></tr>`)
    .join('');

  // Expense entries HTML rows
  const expenseRowsHtml = (expenseBreakdown || [])
    .filter(e => ((e.reason || '').trim() || e.type === 'salary') && parseFloat(e.amount) > 0)
    .map(e => {
      const label = e.type === 'salary' 
        ? `💼 वेतन / एडवांस (${e.salesmanName || 'Staff'})`
        : (e.reason || 'खर्चा');
      return `<tr><td style="padding:2.5px 6px;border-bottom:1px solid #eee;color:#555;">${label}</td><td style="padding:2.5px 6px;border-bottom:1px solid #eee;text-align:right;font-weight:600;">₹${parseFloat(e.amount).toFixed(0)}</td></tr>`;
    })
    .join('');

  // Mobil entries HTML rows
  const mobilRowsHtml = (mobilEntries || [])
    .filter(e => parseFloat(e.amount) > 0)
    .map(e => `<tr><td style="padding:2.5px 6px;border-bottom:1px solid #eee;color:#333;">${e.packSize || e.name || 'मोबिल'}</td><td style="padding:2.5px 6px;border-bottom:1px solid #eee;text-align:center;color:#555;">${e.quantity || 1} Pcs</td><td style="padding:2.5px 6px;border-bottom:1px solid #eee;text-align:right;font-weight:600;">₹${parseFloat(e.amount).toFixed(2)}</td></tr>`)
    .join('');

  // Udhari return entries HTML rows
  const udhariReturnRowsHtml = (udhariReturnEntries || [])
    .filter(e => parseFloat(e.amountReturned) > 0)
    .map(e => `<tr><td style="padding:2.5px 6px;border-bottom:1px solid #eee;color:#555;">${e.customerName}</td><td style="padding:2.5px 6px;border-bottom:1px solid #eee;text-align:right;font-weight:600;">₹${parseFloat(e.amountReturned).toFixed(0)}</td></tr>`)
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    @page { size: A4 portrait; margin: 7mm 9mm; }
    * { margin: 0; padding: 0; box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: 'Helvetica Neue', Arial, sans-serif; background: #fff; color: #1a1a1a; font-size: 10.5px; line-height: 1.3; }
    .page { width: 100%; max-width: 760px; margin: 0 auto; }
    
    .header { 
      background: linear-gradient(135deg, #003C8F 0%, #0052CC 100%);
      color: white; 
      padding: 10px 14px; 
      border-radius: 8px; 
      margin-bottom: 8px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .header-title { font-size: 16px; font-weight: 900; letter-spacing: 0.3px; }
    .header-sub { font-size: 10px; opacity: 0.9; margin-top: 2px; }
    .header-badge { 
      display: inline-block;
      background: rgba(255,111,0,0.95);
      color: white;
      padding: 3px 9px;
      border-radius: 10px;
      font-size: 9.5px;
      font-weight: 700;
    }

    .info-row {
      display: flex;
      justify-content: space-between;
      background: #F8FAFC;
      padding: 6px 12px;
      border-radius: 8px;
      margin-bottom: 8px;
      border: 1px solid #E2E8F0;
    }
    .info-item { text-align: center; }
    .info-label { font-size: 8.5px; color: #64748B; text-transform: uppercase; font-weight: 700; }
    .info-value { font-size: 11px; font-weight: 800; color: #1E293B; margin-top: 1px; }

    .section { 
      background: #fff; 
      border: 1px solid #E2E8F0; 
      border-radius: 8px; 
      padding: 8px 10px; 
      margin-bottom: 8px; 
    }
    .section-title { 
      font-size: 11px; 
      font-weight: 800; 
      color: #003C8F; 
      margin-bottom: 6px;
      padding-bottom: 4px;
      border-bottom: 1.5px solid #E2E8F0;
    }

    .fuel-grid {
      display: flex;
      gap: 10px;
    }
    .fuel-col {
      flex: 1;
      border: 1px solid #E2E8F0;
      border-radius: 6px;
      padding: 6px 8px;
      background: #FAFBFD;
    }

    table { width: 100%; border-collapse: collapse; }
    th { 
      background: #F1F5F9; 
      padding: 3.5px 6px; 
      text-align: left; 
      font-size: 9.5px; 
      font-weight: 700; 
      color: #475569;
      border-bottom: 1.5px solid #CBD5E1;
    }
    th:last-child { text-align: right; }
    td { padding: 3px 6px; border-bottom: 1px solid #F1F5F9; font-size: 10px; }
    td:last-child { text-align: right; }

    .fuel-header { 
      display: flex; 
      align-items: center; 
      margin-bottom: 4px; 
    }
    .fuel-dot { 
      width: 8px; height: 8px; 
      border-radius: 50%; 
      margin-right: 6px; 
    }
    .fuel-name { font-size: 11px; font-weight: 800; }

    .total-row { 
      background: #F0F9FF; 
      padding: 6px 10px; 
      border-radius: 6px; 
      margin-top: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .total-label { font-size: 10.5px; font-weight: 700; color: #475569; }
    .total-value { font-size: 13px; font-weight: 900; color: #003C8F; }

    .shortage-box {
      padding: 6px 10px;
      border-radius: 6px;
      margin-top: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-weight: 900;
      font-size: 11.5px;
    }
    .shortage { background: #FEF2F2; color: #DC2626; border: 1px solid #FECACA; }
    .excess { background: #F0FDF4; color: #16A34A; border: 1px solid #BBF7D0; }

    .two-col-extra {
      display: flex;
      gap: 8px;
      margin-bottom: 8px;
    }
    .two-col-extra > .section {
      flex: 1;
      margin-bottom: 0;
    }

    .footer {
      margin-top: 8px;
      padding-top: 6px;
      border-top: 1.5px dashed #CBD5E1;
      display: flex;
      justify-content: space-between;
      color: #94A3B8;
      font-size: 8.5px;
    }
    .signature-area {
      margin-top: 10px;
      display: flex;
      justify-content: space-between;
    }
    .sig-box {
      text-align: center;
      width: 170px;
    }
    .sig-line {
      border-top: 1px solid #94A3B8;
      margin-top: 24px;
      padding-top: 3px;
      font-size: 9.5px;
      color: #64748B;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="page">
    <!-- Header -->
    <div class="header">
      <div>
        <div class="header-title">⛽ IndianOil Petrol Pump</div>
        <div class="header-sub">दैनिक बिक्री रिपोर्ट (Daily Sales Receipt)</div>
      </div>
      <div style="text-align:right;">
        <span class="header-badge">IOCL Authorized</span>
        <div style="font-size:9px;opacity:0.85;margin-top:3px;">${timeStr}</div>
      </div>
    </div>

    <!-- Info Row -->
    <div class="info-row">
      <div class="info-item">
        <div class="info-label">दिनांक (Date)</div>
        <div class="info-value">${dateStr}</div>
      </div>
      <div class="info-item">
        <div class="info-label">शिफ्ट (Shift)</div>
        <div class="info-value" style="color:#003C8F;font-weight:bold;">${resolvedShiftLabel}</div>
      </div>
      <div class="info-item">
        <div class="info-label">स्टाफ (Staff)</div>
        <div class="info-value">${staffName}</div>
      </div>
      <div class="info-item">
        <div class="info-label">मशीन (Machine)</div>
        <div class="info-value">${machineName}</div>
      </div>
    </div>

    <!-- Fuel Section (Petrol & Diesel Side-by-Side) -->
    <div class="section">
      <div class="section-title">⛽ ईंधन बिक्री विवरण (Fuel Sales Details)</div>
      
      <div class="fuel-grid">
        <!-- Petrol -->
        <div class="fuel-col" style="border-top: 3px solid #FF6F00;">
          <div class="fuel-header">
            <div class="fuel-dot" style="background:#FF6F00;"></div>
            <span class="fuel-name" style="color:#FF6F00;">पेट्रोल (${petrolNozzleId} → Tank 1)</span>
          </div>
          <table>
            <tr><th>विवरण</th><th>मान</th></tr>
            <tr><td>ओपनिंग मीटर</td><td><strong>${petrolOpening}</strong></td></tr>
            <tr><td>क्लोजिंग मीटर</td><td><strong>${petrolClosing}</strong></td></tr>
            <tr><td>टेस्टिंग (L)</td><td>${pTestingDetail}</td></tr>
            <tr><td>शुद्ध बिक्री</td><td><strong>${petrolNetSold.toFixed(4)} L</strong></td></tr>
            <tr><td>रेट (₹/L)</td><td>₹${petrolRate}</td></tr>
            <tr style="background:#FFF7ED;"><td style="font-weight:700;">अपेक्षित राशि</td><td style="font-weight:900;color:#FF6F00;">₹${petrolExpected.toFixed(2)}</td></tr>
          </table>
        </div>

        <!-- Diesel -->
        <div class="fuel-col" style="border-top: 3px solid #0284C7;">
          <div class="fuel-header">
            <div class="fuel-dot" style="background:#0284C7;"></div>
            <span class="fuel-name" style="color:#0284C7;">डीजल (${dieselNozzleId} → Tank 2)</span>
          </div>
          <table>
            <tr><th>विवरण</th><th>मान</th></tr>
            <tr><td>ओपनिंग मीटर</td><td><strong>${dieselOpening}</strong></td></tr>
            <tr><td>क्लोजिंग मीटर</td><td><strong>${dieselClosing}</strong></td></tr>
            <tr><td>टेस्टिंग (L)</td><td>${dTestingDetail}</td></tr>
            <tr><td>शुद्ध बिक्री</td><td><strong>${dieselNetSold.toFixed(4)} L</strong></td></tr>
            <tr><td>रेट (₹/L)</td><td>₹${dieselRate}</td></tr>
            <tr style="background:#F0F9FF;"><td style="font-weight:700;">अपेक्षित राशि</td><td style="font-weight:900;color:#0284C7;">₹${dieselExpected.toFixed(2)}</td></tr>
          </table>
        </div>
      </div>

      <div class="total-row">
        <span class="total-label">ईंधन बिक्री: पेट्रोल (${petrolNetSold.toFixed(2)} L) • डीजल (${dieselNetSold.toFixed(2)} L)</span>
        <span class="total-value">₹${(petrolExpected + dieselExpected).toFixed(2)}</span>
      </div>
      ${Number(totalMobilAmount || 0) > 0 ? `
      <div class="total-row" style="background:#FAF5FF;border-top:1px dashed #DDD6FE;margin-top:4px;">
        <span class="total-label" style="color:#7C3AED;">+ मोबिल ऑयल बिक्री (${totalMobilQty} Pcs):</span>
        <span class="total-value" style="color:#7C3AED;">+₹${Number(totalMobilAmount).toFixed(2)}</span>
      </div>
      ` : ''}
      ${Number(udhariReturnTotal || 0) > 0 ? `
      <div class="total-row" style="background:#F0FDF4;border-top:1px dashed #BBF7D0;margin-top:4px;">
        <span class="total-label" style="color:#16A34A;">+ उधारी वापसी प्राप्त:</span>
        <span class="total-value" style="color:#16A34A;">+₹${Number(udhariReturnTotal).toFixed(2)}</span>
      </div>
      ` : ''}
      <div class="total-row" style="background:#EEF2FF;border-top:1.5px solid #003C8F;margin-top:5px;">
        <span class="total-label" style="color:#003C8F;font-weight:800;">अपेक्षित कुल जमा (Expected Total):</span>
        <span class="total-value" style="color:#003C8F;font-size:14px;">₹${totalExpectedAmount.toFixed(2)}</span>
      </div>
    </div>

    ${(Number(totalMobilAmount || 0) > 0 || udhariReturnTotal > 0) ? `
    <div class="two-col-extra">
      ${Number(totalMobilAmount || 0) > 0 ? `
      <!-- Mobil Section -->
      <div class="section">
        <div class="fuel-header">
          <div class="fuel-dot" style="background:#7C3AED;"></div>
          <span class="fuel-name" style="color:#7C3AED;">🛢️ अतिरिक्त बिक्री: मोबिल ऑयल (Mobil / Lubricants)</span>
        </div>
        <table>
          <tr><th>आइटम / साइज</th><th style="text-align:center;">मात्रा (Qty)</th><th style="text-align:right;">रकम (₹)</th></tr>
          ${mobilRowsHtml}
          <tr style="background:#FAF5FF;">
            <td colspan="2" style="font-weight:700;color:#7C3AED;">कुल मोबिल बिक्री (${totalMobilQty} Pcs)</td>
            <td style="font-weight:900;text-align:right;color:#7C3AED;">₹${Number(totalMobilAmount).toFixed(2)}</td>
          </tr>
        </table>
      </div>
      ` : ''}

      ${udhariReturnTotal > 0 ? `
      <!-- Udhari Return Section -->
      <div class="section">
        <div class="section-title" style="margin-bottom:4px;">📋 उधारी वापसी (Credit Returns)</div>
        <table>
          <tr><th>ग्राहक</th><th>वापसी राशि</th></tr>
          ${udhariReturnRowsHtml}
        </table>
        <div class="total-row" style="margin-top:6px;">
          <span class="total-label">कुल उधारी वापसी</span>
          <span class="total-value" style="color:#16A34A;">₹${udhariReturnTotal.toFixed(0)}</span>
        </div>
      </div>
      ` : ''}
    </div>
    ` : ''}

    <!-- Payment Section -->
    <div class="section">
      <div class="section-title">💰 वसूली विवरण (Payment Collection)</div>
      <table>
        ${coinsAmt > 0 ? `
        <tr><td style="font-weight:600;">💵 कुल कैश (Cash Total)</td><td style="font-weight:700;">₹${cashAmt.toFixed(0)}</td></tr>
        <tr><td style="padding-left:14px;color:#555;">• कैश नोट (Notes)</td><td style="text-align:right;color:#555;">₹${(cashNotesAmt || (cashAmt - coinsAmt)).toFixed(0)}</td></tr>
        <tr><td style="padding-left:14px;color:#555;">• सिक्का / चिल्लर (Coins)</td><td style="text-align:right;color:#555;">₹${coinsAmt.toFixed(0)}</td></tr>
        ` : `
        <tr><td style="font-weight:600;">💵 कैश (Cash)</td><td style="font-weight:700;">₹${cashAmt.toFixed(0)}</td></tr>
        `}
        <tr><td style="font-weight:600;">📱 डिजिटल / कार्ड</td><td style="font-weight:700;">₹${digitalAmt.toFixed(0)}</td></tr>
        ${digitalRowsHtml}
        <tr><td style="font-weight:600;">📒 उधारी (Credit)</td><td style="font-weight:700;">₹${udhariAmt.toFixed(0)}</td></tr>
        ${udhariRowsHtml}
        <tr><td style="font-weight:600;">🧾 खर्चे (Expenses)</td><td style="font-weight:700;">₹${expenseAmt.toFixed(0)}</td></tr>
        ${expenseRowsHtml}
      </table>

      <div class="total-row" style="margin-top:6px;">
        <span class="total-label">कुल वसूली (Total Collection)</span>
        <span class="total-value" style="color:#16A34A;">₹${totalCollection.toFixed(2)}</span>
      </div>

      <div class="shortage-box ${isShortage ? 'shortage' : 'excess'}">
        <span>${isShortage ? '⚠️ कमी (SHORTAGE)' : '✅ अतिरिक्त (EXCESS)'}</span>
        <span>₹${Math.abs(shortageOrExcess).toFixed(2)}</span>
      </div>
    </div>

    <!-- Signature Area -->
    <div class="signature-area">
      <div class="sig-box">
        <div class="sig-line">स्टाफ हस्ताक्षर (Staff)</div>
      </div>
      <div class="sig-box">
        <div class="sig-line">मालिक हस्ताक्षर (Owner)</div>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <span>Generated: ${new Date().toLocaleString('hi-IN')}</span>
      <span>IOCL Petrol Pump Management System</span>
    </div>
  </div>
</body>
</html>`;
};

/**
 * Generates a PDF from the daily entry data and handles downloading/sharing.
 * Uses expo-print for PDF generation and fallback printing,
 * expo-file-system for copying to scoped app storage (preventing Android/Expo Go permission errors),
 * and expo-sharing for the native share sheet.
 */
export const generateAndSharePdf = async (data) => {
  let html;
  try {
    html = generatePdfHtml(data);
  } catch (htmlErr) {
    console.error('HTML generation error:', htmlErr);
    Alert.alert('PDF त्रुटि', 'PDF रसीद तैयार करने में समस्या आई.');
    return { success: false, error: htmlErr };
  }

  const dateStr = new Date(data.entryDate || new Date()).toISOString().split('T')[0];
  const staffShort = (data.staffName || 'Staff').split(' ')[0].replace(/[^a-zA-Z0-9\u0900-\u097F]/g, '');
  const fileName = `IOCL_${data.machineName || 'Machine'}_${staffShort}_${dateStr}.pdf`;

  try {
    // 1. Generate PDF with base64 so we can write it into the scoped app directory
    const printResult = await Print.printToFileAsync({
      html,
      base64: true,
    });

    let targetUri = printResult.uri;

    // 2. On Android/iOS, write into FileSystem.documentDirectory or cacheDirectory
    // This ensures FilePermissionService allows ExpoSharing to read the file!
    try {
      const baseDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
      if (baseDir && printResult.base64) {
        const destUri = `${baseDir}${fileName}`;
        await FileSystem.writeAsStringAsync(destUri, printResult.base64, {
          encoding: FileSystem.EncodingType.Base64,
        });
        targetUri = destUri;
      }
    } catch (fsErr) {
      console.warn('FileSystem scoped write note:', fsErr?.message || fsErr);
    }

    // 3. Attempt sharing via native share sheet
    let shareSuccess = false;
    try {
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable && targetUri) {
        await Sharing.shareAsync(targetUri, {
          mimeType: 'application/pdf',
          dialogTitle: `${fileName} — Daily Sales Receipt`,
          UTI: 'com.adobe.pdf',
        });
        shareSuccess = true;
      }
    } catch (shareErr) {
      console.warn('ExpoSharing rejected or dismissed, falling back to system Print/Save as PDF:', shareErr?.message);
      // Fallback: Directly launch native system Print / "Save as PDF" spooler!
      await Print.printAsync({ html });
      shareSuccess = true;
    }

    if (!shareSuccess) {
      // If sharing was unavailable (e.g. tablet or simulator), open native Print dialog directly
      await Print.printAsync({ html });
    }

    return { success: true, uri: targetUri };
  } catch (error) {
    console.error('PDF generation error:', error);
    // Final safety net: launch native Print dialog so user still gets their PDF
    try {
      if (html) {
        await Print.printAsync({ html });
        return { success: true };
      }
    } catch (finalPrintErr) {
      console.error('Final print fallback error:', finalPrintErr);
    }
    Alert.alert('PDF त्रुटि', error.message || 'PDF बनाने में त्रुटि आई.');
    return { success: false, error };
  }
};
