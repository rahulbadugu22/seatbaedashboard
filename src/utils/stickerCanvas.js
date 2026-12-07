import QRCode from 'qrcode';

export const DEFAULT_SEAT_STICKER_DESIGN = {
  cardBgColor: '#FFFFFF',
  borderColor: '#E50914',
  headerTitleColor: '#0B1117',
  headerTaglineColor: '#E50914',
  qrColor: '#000000',
  qrBgColor: '#FFFFFF',
  badgeBgColor: '#E50914',
  badgePrimaryTextColor: '#FFFFFF',
  badgeSecondaryTextColor: '#FFFFFF',
  footerTextColor: '#475569',
  showLogo: true,
  headerTitle: '{theatre}',
  headerTagline: 'POWERED BY SEATBAE',
  badgeTopText: '{screen}',
  badgeMainText: '{row} • {seat}',
  footerLines: ['🍿 Scan to Order Snacks to Your Seat']
};

export const DEFAULT_COUNTER_STICKER_DESIGN = {
  cardBgColor: '#FFFFFF',
  borderColor: '#E50914',
  headerTitleColor: '#0B1117',
  headerTaglineColor: '#E50914',
  qrColor: '#000000',
  qrBgColor: '#FFFFFF',
  badgeBgColor: '#0B1117',
  badgePrimaryTextColor: '#F5C518',
  badgeSecondaryTextColor: '#FFFFFF',
  footerTextColor: '#475569',
  showLogo: true,
  headerTitle: '{theatre}',
  headerTagline: 'POWERED BY SEATBAE',
  badgeTopText: 'EXPRESS COUNTER STANDEE',
  badgeMainText: 'Select Seat or Counter Pickup',
  footerLines: ['📱 Scan to Order From Your Phone']
};

export function resolveStickerTemplate(text, { theatreName, screen, row, seat } = {}) {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/\{theatre\}/gi, theatreName || 'Seatbae Cinema')
    .replace(/\{screen\}/gi, screen || 'Screen 1')
    .replace(/\{row\}/gi, row || 'Row A')
    .replace(/\{seat\}/gi, seat || 'Seat 1');
}

export function normalizeStickerDesign(design, type = 'seat') {
  const defaults =
    type === 'counter' ? DEFAULT_COUNTER_STICKER_DESIGN : DEFAULT_SEAT_STICKER_DESIGN;
  if (!design || typeof design !== 'object') return { ...defaults };
  return {
    ...defaults,
    ...design,
    footerLines: Array.isArray(design.footerLines)
      ? design.footerLines.map((l) => String(l ?? ''))
      : defaults.footerLines
  };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawSeatbaeLogoFallback(ctx, cx, cy, radius, accentColor = '#E50914') {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = accentColor;
  ctx.stroke();
  ctx.font = 'italic 900 18px Outfit, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0B1117';
  ctx.fillText('SB', cx, cy + 1);
  ctx.restore();
}

/**
 * Renders a complete, print-grade customized Seatbae QR sticker card (with dynamic colors,
 * logo, customizable header/badge/footer texts, and high-res QR code) as a PNG data URL.
 */
export async function renderStickerCardDataUrl({
  theatreName = 'Seatbae Cinema',
  type = 'seat',
  screen = 'Screen 1',
  row = 'Row A',
  seat = 'Seat 1',
  targetUrl,
  qrDataUrl,
  designConfig
}) {
  const design = normalizeStickerDesign(designConfig, type);
  const tokens = { theatreName, screen, row, seat };

  const titleText = resolveStickerTemplate(design.headerTitle, tokens).trim();
  const taglineText = resolveStickerTemplate(design.headerTagline, tokens).trim();
  const topBadgeText = resolveStickerTemplate(design.badgeTopText, tokens).trim();
  const mainBadgeText = resolveStickerTemplate(design.badgeMainText, tokens).trim();
  const footerTexts = (design.footerLines || [])
    .map((l) => resolveStickerTemplate(l, tokens).trim())
    .filter(Boolean);

  const hasHeader = design.showLogo || Boolean(titleText) || Boolean(taglineText);
  const hasBadge = Boolean(topBadgeText) || Boolean(mainBadgeText);

  const headerBlockH = hasHeader ? 120 : 28;
  const qrBoxSize = 460;
  const badgeH = hasBadge ? (topBadgeText && mainBadgeText ? 132 : 88) : 0;
  const footerH = footerTexts.length > 0 ? footerTexts.length * 32 + 24 : 20;

  const W = 720;
  const H = Math.max(760, 48 + headerBlockH + qrBoxSize + (hasBadge ? badgeH + 36 : 20) + footerH + 36);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return qrDataUrl;

  // Outer card background
  ctx.fillStyle = design.cardBgColor;
  ctx.fillRect(0, 0, W, H);

  // Outer rounded card with custom border color
  const pad = 16;
  drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 48);
  ctx.fillStyle = design.cardBgColor;
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = design.borderColor;
  ctx.stroke();

  let cursorY = 64;

  // Header (Logo + Title + Tagline)
  if (hasHeader) {
    const logoSize = design.showLogo ? 84 : 0;
    const hasHeaderText = Boolean(titleText) || Boolean(taglineText);
    const logoX = hasHeaderText ? 96 : (W - logoSize) / 2;
    const logoY = cursorY;

    if (design.showLogo) {
      const logoImg = await loadImage('/seatbae-logo.svg');
      if (logoImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(logoX + logoSize / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
        ctx.restore();
      } else {
        drawSeatbaeLogoFallback(
          ctx,
          logoX + logoSize / 2,
          logoY + logoSize / 2,
          logoSize / 2,
          design.borderColor
        );
      }
    }

    if (hasHeaderText) {
      const textStartX = design.showLogo ? logoX + logoSize + 20 : W / 2;
      ctx.textAlign = design.showLogo ? 'left' : 'center';
      ctx.textBaseline = 'alphabetic';
      const maxTextW = design.showLogo ? W - textStartX - 56 : W - 120;

      if (titleText) {
        ctx.fillStyle = design.headerTitleColor;
        ctx.font = '800 30px Outfit, "Plus Jakarta Sans", Arial, sans-serif';
        let displayTitle = titleText;
        while (ctx.measureText(displayTitle).width > maxTextW && displayTitle.length > 6) {
          displayTitle = `${displayTitle.slice(0, -4)}...`;
        }
        ctx.fillText(displayTitle, textStartX, logoY + (taglineText ? 36 : 50));
      }

      if (taglineText) {
        ctx.fillStyle = design.headerTaglineColor;
        ctx.font = '800 18px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(taglineText, textStartX, logoY + (titleText ? 68 : 50));
      }
    }

    cursorY += 116;
  }

  // QR Frame Box
  const qrBoxX = (W - qrBoxSize) / 2;
  const qrBoxY = cursorY;
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 30);
  ctx.fillStyle = design.qrBgColor;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  const highResQrUrl = targetUrl
    ? await QRCode.toDataURL(targetUrl, {
        errorCorrectionLevel: 'H',
        margin: 2,
        width: 420,
        color: { dark: design.qrColor, light: design.qrBgColor }
      })
    : qrDataUrl;

  const qrImg = await loadImage(highResQrUrl);
  if (qrImg) {
    const qrDrawSize = 412;
    const qrDrawX = qrBoxX + (qrBoxSize - qrDrawSize) / 2;
    const qrDrawY = qrBoxY + (qrBoxSize - qrDrawSize) / 2;
    ctx.drawImage(qrImg, qrDrawX, qrDrawY, qrDrawSize, qrDrawSize);
  }

  cursorY = qrBoxY + qrBoxSize + 32;

  // Bottom Pill Badge
  if (hasBadge) {
    const pillX = 68;
    const pillW = W - pillX * 2;
    drawRoundedRect(ctx, pillX, cursorY, pillW, badgeH, 26);
    ctx.fillStyle = design.badgeBgColor;
    ctx.fill();

    ctx.textAlign = 'center';
    if (topBadgeText && mainBadgeText) {
      ctx.fillStyle = design.badgePrimaryTextColor;
      ctx.font =
        type === 'counter' ? '900 24px Outfit, Arial, sans-serif' : '800 22px Outfit, Arial, sans-serif';
      ctx.fillText(type === 'seat' ? topBadgeText.toUpperCase() : topBadgeText, W / 2, cursorY + 48);

      ctx.fillStyle = design.badgeSecondaryTextColor;
      ctx.font =
        type === 'counter'
          ? '700 24px "Plus Jakarta Sans", Arial, sans-serif'
          : '900 35px Outfit, Arial, sans-serif';
      ctx.fillText(mainBadgeText, W / 2, cursorY + 98);
    } else {
      const onlyText = topBadgeText || mainBadgeText;
      ctx.fillStyle = topBadgeText ? design.badgePrimaryTextColor : design.badgeSecondaryTextColor;
      ctx.font = '900 30px Outfit, Arial, sans-serif';
      ctx.fillText(onlyText, W / 2, cursorY + 54);
    }

    cursorY += badgeH + 40;
  }

  // Dynamic Footer Text Lines
  if (footerTexts.length > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = design.footerTextColor;
    ctx.font = '700 21px "Plus Jakarta Sans", Arial, sans-serif';
    footerTexts.forEach((line, idx) => {
      ctx.fillText(line, W / 2, cursorY + idx * 32);
    });
  }

  return canvas.toDataURL('image/png');
}

export async function downloadStickerCardPng(stickerOptions) {
  const pngUrl = await renderStickerCardDataUrl(stickerOptions);
  const a = document.createElement('a');
  a.href = pngUrl;
  const safeTheatre = (stickerOptions.theatreName || 'seatbae')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  a.download =
    stickerOptions.type === 'counter'
      ? `seatbae-counter-standee-${safeTheatre}.png`
      : `seatbae-${safeTheatre}-${stickerOptions.screen}-${stickerOptions.row}-${stickerOptions.seat}.png`
          .toLowerCase()
          .replace(/\s+/g, '-');
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
