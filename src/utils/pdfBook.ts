import { jsPDF } from 'jspdf';
import { LibraryBook } from '../types';

function toSafePdfFilename(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[^\u0980-\u09FFa-zA-Z0-9\s_-]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 60);
  return `${cleaned || 'alor-pothe-sofor-book'}.pdf`;
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const testLine = current ? `${current} ${word}` : word;
      if (ctx.measureText(testLine).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = testLine;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function toBanglaDigits(num: number): string {
  const map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num)
    .split('')
    .map((ch) => (ch >= '0' && ch <= '9' ? map[Number(ch)] : ch))
    .join('');
}

async function generateAndDownloadCanvasPdf(
  book: LibraryBook,
  categoryName: string
): Promise<void> {
  const PAGE_W = 1240;
  const PAGE_H = 1754;
  const fontStack = '"Hind Siliguri", "Plus Jakarta Sans", sans-serif';

  // Ensure webfonts are ready if supported
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const coverImg = book.coverUrl ? await loadImage(book.coverUrl) : null;

  // Measure body lines first to paginate cleanly
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = PAGE_W;
  measureCanvas.height = PAGE_H;
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('ক্যানভাস তৈরি করা যায়নি');
  }

  const marginX = 105;
  const contentWidth = PAGE_W - marginX * 2;
  mCtx.font = `400 28px ${fontStack}`;
  const allBodyLines = wrapTextLines(mCtx, book.content || book.summary, contentWidth);

  const lineHeight = 46;
  const bodyTop = 190;
  const bodyBottom = PAGE_H - 130;
  const linesPerPage = Math.floor((bodyBottom - bodyTop) / lineHeight);

  const contentChunks: string[][] = [];
  for (let i = 0; i < allBodyLines.length; i += linesPerPage) {
    contentChunks.push(allBodyLines.slice(i, i + linesPerPage));
  }
  if (contentChunks.length === 0) {
    contentChunks.push([book.summary || book.title]);
  }

  const totalPages = 1 + contentChunks.length;
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'px',
    format: [PAGE_W, PAGE_H],
    compress: true,
  });

  // --- PAGE 1: COVER PAGE ---
  const coverCanvas = document.createElement('canvas');
  coverCanvas.width = PAGE_W;
  coverCanvas.height = PAGE_H;
  const ctx = coverCanvas.getContext('2d');
  if (!ctx) throw new Error('কভার পৃষ্ঠা তৈরি করা যায়নি');

  // Warm parchment background
  ctx.fillStyle = '#F8F7F4';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  // Subtle top accent band & double border frame
  ctx.fillStyle = '#14533C';
  ctx.fillRect(0, 0, PAGE_W, 24);
  ctx.strokeStyle = '#C9A227';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 56, PAGE_W - 96, PAGE_H - 112);
  ctx.strokeStyle = '#14533C';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(62, 70, PAGE_W - 124, PAGE_H - 140);

  // Portal header label
  ctx.fillStyle = '#14533C';
  ctx.font = `600 26px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.fillText('আলোর পথে সফর · ডিজিটাল পাঠাগার', PAGE_W / 2, 130);

  // Cover artwork (3:4 portrait frame)
  const artW = 540;
  const artH = 720;
  const artX = (PAGE_W - artW) / 2;
  const artY = 175;

  if (coverImg) {
    ctx.save();
    ctx.fillStyle = '#EAE6DC';
    ctx.fillRect(artX - 8, artY - 8, artW + 16, artH + 16);
    ctx.drawImage(coverImg, artX, artY, artW, artH);
    ctx.strokeStyle = '#C9A227';
    ctx.lineWidth = 3;
    ctx.strokeRect(artX, artY, artW, artH);
    ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(artX, artY, artX + artW, artY + artH);
    grad.addColorStop(0, '#14533C');
    grad.addColorStop(1, '#0B3526');
    ctx.fillStyle = grad;
    ctx.fillRect(artX, artY, artW, artH);
    ctx.strokeStyle = '#C9A227';
    ctx.lineWidth = 3;
    ctx.strokeRect(artX + 20, artY + 20, artW - 40, artH - 40);
  }

  // Category tag text
  ctx.fillStyle = '#8F6A16';
  ctx.font = `600 24px ${fontStack}`;
  ctx.fillText(`বিষয়: ${categoryName}`, PAGE_W / 2, artY + artH + 74);

  // Book title (wrapped up to 2 lines)
  ctx.fillStyle = '#17201C';
  ctx.font = `700 48px ${fontStack}`;
  const titleLines = wrapTextLines(ctx, book.title, PAGE_W - 220).slice(0, 2);
  let titleY = artY + artH + 140;
  for (const tl of titleLines) {
    ctx.fillText(tl, PAGE_W / 2, titleY);
    titleY += 62;
  }

  // Author
  ctx.fillStyle = '#4A5751';
  ctx.font = `500 30px ${fontStack}`;
  ctx.fillText(`লেখক / সংকলন: ${book.author}`, PAGE_W / 2, titleY + 18);

  // Summary excerpt box
  ctx.fillStyle = '#37433E';
  ctx.font = `400 24px ${fontStack}`;
  const sumLines = wrapTextLines(ctx, book.summary, PAGE_W - 260).slice(0, 4);
  let sumY = titleY + 86;
  for (const sl of sumLines) {
    ctx.fillText(sl, PAGE_W / 2, sumY);
    sumY += 38;
  }

  // Bottom footer on cover
  ctx.fillStyle = '#526059';
  ctx.font = `500 22px ${fontStack}`;
  ctx.fillText(
    `মোট পৃষ্ঠা: ${toBanglaDigits(totalPages)} · ডাউনলোডকৃত ডিজিটাল সংস্করণ`,
    PAGE_W / 2,
    PAGE_H - 96
  );

  const coverData = coverCanvas.toDataURL('image/jpeg', 0.92);
  pdf.addImage(coverData, 'JPEG', 0, 0, PAGE_W, PAGE_H);

  // --- PAGES 2..N: CONTENT PAGES ---
  for (let p = 0; p < contentChunks.length; p++) {
    pdf.addPage([PAGE_W, PAGE_H], 'portrait');
    const pageCanvas = document.createElement('canvas');
    pageCanvas.width = PAGE_W;
    pageCanvas.height = PAGE_H;
    const pCtx = pageCanvas.getContext('2d');
    if (!pCtx) continue;

    pCtx.fillStyle = '#FCFBF8';
    pCtx.fillRect(0, 0, PAGE_W, PAGE_H);

    // Running header
    pCtx.fillStyle = '#14533C';
    pCtx.fillRect(marginX, 118, contentWidth, 2);
    pCtx.font = `600 22px ${fontStack}`;
    pCtx.textAlign = 'left';
    pCtx.fillText(book.title, marginX, 98);
    pCtx.textAlign = 'right';
    pCtx.fillStyle = '#526059';
    pCtx.fillText('আলোর পথে সফর · পাঠাগার', PAGE_W - marginX, 98);

    // Body lines
    pCtx.textAlign = 'left';
    let y = bodyTop;
    for (const line of contentChunks[p]) {
      const isHeading = line.startsWith('অধ্যায়') || line.startsWith('পর্ব');
      pCtx.font = isHeading ? `700 32px ${fontStack}` : `400 28px ${fontStack}`;
      pCtx.fillStyle = isHeading ? '#14533C' : '#1F2925';
      if (line) {
        pCtx.fillText(line, marginX, y);
      }
      y += lineHeight;
    }

    // Running footer
    pCtx.fillStyle = '#E4E1D8';
    pCtx.fillRect(marginX, PAGE_H - 102, contentWidth, 2);
    pCtx.fillStyle = '#526059';
    pCtx.font = `500 21px ${fontStack}`;
    pCtx.textAlign = 'center';
    pCtx.fillText(
      `পৃষ্ঠা ${toBanglaDigits(p + 2)} / ${toBanglaDigits(totalPages)}`,
      PAGE_W / 2,
      PAGE_H - 64
    );

    const pageData = pageCanvas.toDataURL('image/jpeg', 0.9);
    pdf.addImage(pageData, 'JPEG', 0, 0, PAGE_W, PAGE_H);
  }

  pdf.save(toSafePdfFilename(book.title));
}

export async function downloadBookAsPdf(
  book: LibraryBook,
  categoryName: string
): Promise<void> {
  const filename = toSafePdfFilename(book.title);

  // If an explicit pdfUrl is provided by admin, try direct Blob download first
  if (book.pdfUrl && book.pdfUrl.trim()) {
    try {
      const response = await fetch(book.pdfUrl.trim());
      if (response.ok) {
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
        return;
      }
    } catch {
      // Fall back to rich canvas PDF generation if remote server blocks CORS
    }
  }

  await generateAndDownloadCanvasPdf(book, categoryName);
}
