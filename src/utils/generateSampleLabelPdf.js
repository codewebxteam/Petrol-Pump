import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { Alert } from 'react-native';
import { PUMP_LOGO_BASE64 } from './pumpLogoBase64';

/**
 * Generates official Annexure S-2 HTML matching the official Tank Lorry retention slip.
 * Layout: 2x2 Grid on A4 Portrait (4 slips per A4 sheet):
 * - Each seal entry prints 2 identical copies side-by-side in one half of an A4 page.
 * - 1 seal  -> 1 A4 page (Top half: 2 copies of Seal 1; Bottom half: empty)
 * - 2 seals -> 1 A4 page (Top half: 2 copies of Seal 1; Bottom half: 2 copies of Seal 2)
 * - 3 seals -> 2 A4 pages (Page 1: Seal 1 x2 + Seal 2 x2; Page 2 Top half: Seal 3 x2)
 */
export const generateSampleLabelHtml = (data) => {
  const {
    retailOutletName = 'Baijnath',
    retailOutletAddress = '',
  } = data;

  const fullOutlet = retailOutletAddress 
    ? `${retailOutletName}, ${retailOutletAddress}` 
    : retailOutletName;

  // Determine list of seal entries to render
  const rawSeals = (Array.isArray(data.sealEntries) && data.sealEntries.length > 0)
    ? data.sealEntries
    : [{
        roTankNo: data.roTankNo || '',
        aluminumSealNos: data.aluminumSealNos || '',
        woodenBoxSealNos: data.woodenBoxSealNos || ''
      }];

  // Clean empty-only entries if there are multiple entries
  const validSeals = rawSeals.filter((s, idx) => {
    if (idx === 0) return true; // keep at least 1st
    return (s.roTankNo || s.aluminumSealNos || s.woodenBoxSealNos);
  });

  const sealEntries = validSeals.length > 0 ? validSeals : rawSeals;
  const totalSeals = sealEntries.length;

  const renderSlipCard = (seal, sealNum, copyNum) => {
    const isMultiSeals = totalSeals > 1;
    const headerTag = isMultiSeals
      ? `ANNEXURE - S-2 &nbsp;|&nbsp; SEAL #${sealNum}/${totalSeals} &nbsp;|&nbsp; COPY ${copyNum}/2`
      : `ANNEXURE - S-2 &nbsp;|&nbsp; COPY ${copyNum}/2`;

    return `
      <div class="slip-container">
        <!-- Top Reference -->
        <div class="top-annexure">${headerTag}</div>

        <!-- Official Header with IndianOil Logo -->
        <table class="header-table">
          <tr>
            <td class="logo-cell">
              <img src="${PUMP_LOGO_BASE64}" class="logo-img" alt="IOCL" />
              <div class="logo-caption">IndianOil</div>
            </td>
            <td class="title-cell">
              <div class="main-title">SAMPLE LABEL - TANK LORRY RETENTION SAMPLE</div>
              <div class="sub-title">DRAWN AT RETAIL OUTLETS</div>
            </td>
          </tr>
        </table>

        <!-- Supply Location & Division Row -->
        <div class="meta-row">
          <div class="meta-group" style="flex: 1;">
            <span class="meta-label">SUPPLY LOC:</span>
            <span class="dotted-fill">${data.supplyLocation || 'Baitalpur'}</span>
          </div>
          <div class="meta-group" style="flex: 1; margin-left: 6px;">
            <span class="meta-label">DIV/REGION:</span>
            <span class="dotted-fill">${data.divisionRegion || 'Baitalpur'}</span>
          </div>
        </div>

        <!-- Numbered Checklist Form -->
        <div class="form-block">
          <!-- 1 -->
          <div class="field-row">
            <span class="field-num">1.</span>
            <span class="field-label">Retail Outlet :</span>
            <span class="field-dots">${fullOutlet || 'Baijnath'}</span>
          </div>

          <!-- 2 -->
          <div class="field-row">
            <span class="field-num">2.</span>
            <span class="field-label">Oil Company :</span>
            <span class="field-dots">${data.oilCompany || 'IOCL'}</span>
          </div>

          <!-- 3 -->
          <div class="field-row">
            <span class="field-num">3.</span>
            <span class="field-label">Product :</span>
            <span class="field-dots">
              ${data.product ? `<span class="badge-tag">${data.product}</span>` : 'MS / HSD'}
            </span>
          </div>

          <!-- 4 -->
          <div class="field-row">
            <span class="field-num">4.</span>
            <span class="field-label">Source of sample :</span>
            <span class="field-dots">${data.sourceOfSample || 'Tank Lorry Nozzle / Delivery Hose'}</span>
          </div>

          <!-- 5 -->
          <div class="split-field-row">
            <div class="split-half" style="margin-right: 6px;">
              <span class="field-num">5.</span>
              <span class="field-label">T/L No. :</span>
              <span class="field-dots">${data.tankLorryNo || ''}</span>
            </div>
            <div class="split-half">
              <span class="field-label">Inv No. :</span>
              <span class="field-dots">${data.invoiceNo || ''}</span>
            </div>
          </div>

          <!-- 6 -->
          <div class="split-field-row">
            <div class="split-half" style="margin-right: 6px;">
              <span class="field-num">6.</span>
              <span class="field-label">Drawn on :</span>
              <span class="field-dots">${data.sampleDate || ''}</span>
            </div>
            <div class="split-half">
              <span class="field-label">at :</span>
              <span class="field-dots">${data.sampleTime ? `${data.sampleTime} hrs` : ''}</span>
            </div>
          </div>

          <!-- 7 -->
          <div class="field-row" style="margin-bottom: 1px;">
            <span class="field-num">7.</span>
            <span class="field-label">Density at 15 Deg C</span>
          </div>
          <div class="field-row" style="padding-left: 12px;">
            <span class="field-label" style="font-weight: 600;">a) Challan :</span>
            <span class="field-dots">${data.challanDensity ? `${data.challanDensity} kg/m³` : ''}</span>
          </div>
          <div class="field-row" style="padding-left: 12px;">
            <span class="field-label" style="font-weight: 600;">b) Lorry sample :</span>
            <span class="field-dots">${data.lorryDensity ? `${data.lorryDensity} kg/m³` : ''}</span>
          </div>

          <!-- 8 -->
          <div class="field-row">
            <span class="field-num">8.</span>
            <span class="field-label">RO Tank No. decanted :</span>
            <span class="field-dots">${seal.roTankNo || ''}</span>
          </div>

          <!-- 9 -->
          <div class="field-row">
            <span class="field-num">9.</span>
            <span class="field-label">Seals of Aluminum container :</span>
            <span class="field-dots">${seal.aluminumSealNos || ''}</span>
          </div>

          <!-- 10 -->
          <div class="field-row">
            <span class="field-num">10.</span>
            <span class="field-label">Seals of wooden box :</span>
            <span class="field-dots">${seal.woodenBoxSealNos || ''}</span>
          </div>
        </div>

        <!-- Mandatory Certification -->
        <div class="cert-box">
          Certified that empty containers had been rinsed with the products before drawing of samples in my presence and the sample is retained after proper labeling and sealing.
        </div>

        <!-- Signatures & Authority Section -->
        <table class="sig-table">
          <tr>
            <td class="sig-lbl">Signature of Dealer/Rep :</td>
            <td class="sig-dot"></td>
          </tr>
          <tr>
            <td class="sig-lbl">Name of Dealer/Rep :</td>
            <td class="sig-dot">${data.dealerRepName || 'Baijnath'}</td>
          </tr>
          <tr>
            <td class="sig-lbl">Seal / rubber Stamp :</td>
            <td class="sig-dot"></td>
          </tr>
          <tr>
            <td class="sig-lbl">Place and Date :</td>
            <td class="sig-dot">${data.placeAndDate || 'Baitalpur'}</td>
          </tr>
          <tr>
            <td class="sig-lbl">Signature of T/L driver :</td>
            <td class="sig-dot"></td>
          </tr>
          <tr>
            <td class="sig-lbl">Name of T/L driver :</td>
            <td class="sig-dot">${data.driverName || ''}</td>
          </tr>
          <tr>
            <td class="sig-lbl">Driver Mobile No. :</td>
            <td class="sig-dot">${data.driverPhone || ''}</td>
          </tr>
          <tr>
            <td class="sig-lbl">Transporter's name :</td>
            <td class="sig-dot">${data.transporterName || ''}</td>
          </tr>
          <tr>
            <td class="sig-lbl">Oil Company :</td>
            <td class="sig-dot">${data.oilCompanyFooter || 'IOCL'}</td>
          </tr>
        </table>
      </div>
    `;
  };

  // Group seals into A4 pages: 2 seals per A4 page (each seal repeated 2x side-by-side in its half)
  const sealChunks = [];
  for (let i = 0; i < sealEntries.length; i += 2) {
    sealChunks.push(sealEntries.slice(i, i + 2));
  }

  const totalA4Pages = sealChunks.length;
  const pagesHtml = sealChunks.map((chunk, pageIdx) => {
    const isLastA4 = pageIdx === totalA4Pages - 1;
    const pageClass = !isLastA4 ? 'a4-page page-break' : 'a4-page';
    const topSeal = chunk[0];
    const bottomSeal = chunk[1];
    const topSealNum = pageIdx * 2 + 1;
    const bottomSealNum = pageIdx * 2 + 2;

    return `
    <div class="${pageClass}">
      <!-- Top Half of A4: 2 Copies Side-by-Side -->
      <div class="half-row ${bottomSeal ? 'half-row-cut' : ''}">
        <div class="half-col half-col-cut">
          ${renderSlipCard(topSeal, topSealNum, 1)}
        </div>
        <div class="half-col">
          ${renderSlipCard(topSeal, topSealNum, 2)}
        </div>
      </div>

      <!-- Bottom Half of A4: 2 Copies Side-by-Side (if 2nd seal exists on this page) -->
      ${bottomSeal ? `
      <div class="half-row">
        <div class="half-col half-col-cut">
          ${renderSlipCard(bottomSeal, bottomSealNum, 1)}
        </div>
        <div class="half-col">
          ${renderSlipCard(bottomSeal, bottomSealNum, 2)}
        </div>
      </div>
      ` : '<div class="half-row half-row-empty"></div>'}
    </div>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Annexure S-2 Sample Label</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 5mm;
    }
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      font-family: 'Helvetica Neue', Arial, sans-serif;
    }
    body {
      background: #ffffff;
      color: #111111;
      font-size: 8px;
      line-height: 1.25;
    }
    .a4-page {
      width: 100%;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
    }
    .page-break {
      page-break-after: always;
      break-after: page;
    }
    .half-row {
      display: flex;
      flex-direction: row;
      width: 100%;
      height: 134mm;
      align-items: stretch;
    }
    .half-row-cut {
      border-bottom: 1px dashed #94a3b8;
      padding-bottom: 2mm;
      margin-bottom: 2mm;
    }
    .half-row-empty {
      height: 134mm;
    }
    .half-col {
      flex: 1;
      width: 50%;
      display: flex;
    }
    .half-col-cut {
      border-right: 1px dashed #94a3b8;
      padding-right: 2.5mm;
      margin-right: 2.5mm;
    }
    .slip-container {
      width: 100%;
      border: 1.2px solid #111;
      padding: 6px 8px;
      background: #fff;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .top-annexure {
      text-align: right;
      font-size: 7.5px;
      font-weight: 800;
      letter-spacing: 0.3px;
      text-decoration: underline;
      margin-bottom: 3px;
    }
    .header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 5px;
      padding-bottom: 3px;
      border-bottom: 1px solid #111;
    }
    .logo-cell {
      width: 36px;
      text-align: center;
      vertical-align: middle;
    }
    .logo-img {
      width: 26px;
      height: 26px;
      object-fit: contain;
    }
    .logo-caption {
      font-size: 6.5px;
      font-weight: 800;
      color: #003C8F;
      margin-top: 1px;
    }
    .title-cell {
      text-align: center;
      vertical-align: middle;
      padding: 0 4px;
    }
    .main-title {
      font-size: 8.5px;
      font-weight: 900;
      letter-spacing: 0.3px;
      text-transform: uppercase;
      line-height: 1.2;
    }
    .sub-title {
      font-size: 7.5px;
      font-weight: 800;
      letter-spacing: 0.2px;
      text-transform: uppercase;
      margin-top: 2px;
    }

    .meta-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin: 4px 0 5px 0;
      font-size: 7.5px;
      font-weight: 700;
    }
    .meta-group {
      display: flex;
      align-items: baseline;
      min-width: 0;
    }
    .meta-label {
      white-space: nowrap;
      margin-right: 3px;
    }
    .dotted-fill {
      flex: 1;
      border-bottom: 1px dotted #000;
      padding: 0 3px;
      font-weight: 800;
      color: #003C8F;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .form-block {
      margin-bottom: 4px;
    }
    .field-row {
      display: flex;
      align-items: baseline;
      margin-bottom: 3px;
      font-size: 7.8px;
    }
    .field-num {
      width: 13px;
      font-weight: 800;
      flex-shrink: 0;
    }
    .field-label {
      font-weight: 700;
      flex-shrink: 0;
      margin-right: 4px;
    }
    .field-dots {
      flex: 1;
      border-bottom: 1px dotted #000;
      padding-left: 3px;
      font-weight: 800;
      color: #000;
      min-height: 11px;
      word-break: break-word;
    }
    .split-field-row {
      display: flex;
      align-items: baseline;
      margin-bottom: 3px;
      font-size: 7.8px;
    }
    .split-half {
      display: flex;
      align-items: baseline;
      flex: 1;
      min-width: 0;
    }

    .cert-box {
      margin: 4px 0;
      padding: 4px 6px;
      border: 1px solid #333;
      background: #fafafa;
      font-size: 7px;
      line-height: 1.25;
      text-align: justify;
      font-style: italic;
    }

    .sig-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 3px;
      font-size: 7.5px;
    }
    .sig-table td {
      padding: 2px 1px;
      vertical-align: bottom;
    }
    .sig-lbl {
      font-weight: 700;
      width: 50%;
    }
    .sig-dot {
      border-bottom: 1px dotted #000;
      width: 50%;
      font-weight: 800;
      color: #000;
      min-height: 11px;
      padding-left: 3px;
      word-break: break-word;
    }
    .badge-tag {
      background: #003C8F;
      color: #fff;
      padding: 1px 4px;
      border-radius: 3px;
      font-size: 7px;
      font-weight: 800;
      display: inline-block;
    }
  </style>
</head>
<body>
${pagesHtml}
</body>
</html>`;
};

/**
 * Creates and prints / shares the PDF
 */
export const generateAndShareSampleLabelPdf = async (data) => {
  let html = '';
  try {
    html = generateSampleLabelHtml(data);
    const invoiceSlug = (data.invoiceNo || 'sample').replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = `Sample_Label_${data.product || 'MS_HSD'}_${invoiceSlug}_${Date.now()}.pdf`;

    // 1. Generate PDF file via expo-print with base64
    const printResult = await Print.printToFileAsync({
      html,
      base64: true
    });

    let targetUri = printResult.uri;

    // 2. Write to scoped app directory to prevent Android FilePermission issues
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

    // 3. Share PDF
    let shareSuccess = false;
    try {
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable && targetUri) {
        await Sharing.shareAsync(targetUri, {
          mimeType: 'application/pdf',
          dialogTitle: `${fileName} — Retention Sample Label`,
          UTI: 'com.adobe.pdf',
        });
        shareSuccess = true;
      }
    } catch (shareErr) {
      console.warn('ExpoSharing fallback to Print:', shareErr?.message);
      await Print.printAsync({ html });
      shareSuccess = true;
    }

    if (!shareSuccess) {
      await Print.printAsync({ html });
    }

    return { success: true, uri: targetUri };
  } catch (error) {
    console.error('Sample Label PDF generation error:', error);
    try {
      if (html) {
        await Print.printAsync({ html });
        return { success: true };
      }
    } catch (printErr) {
      console.error('Final print error:', printErr);
    }
    Alert.alert('PDF Error', error.message || 'Failed to generate Sample Label PDF.');
    return { success: false, error };
  }
};
