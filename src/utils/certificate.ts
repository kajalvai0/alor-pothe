import { CategoryId, Language, LearnerProfile } from '../types';
import { CATEGORIES, UI_TEXT } from '../data/translations';

export const SEAL_IMAGE_PATH = '/src/assets/images/seal_knowledge_crest_1796080747271.jpg';

interface CertificateDownloadParams {
  profile: LearnerProfile;
  score: number;
  maxScore: number;
  accuracy: number;
  categoryId: CategoryId | 'all';
  categoryName?: string;
  language: Language;
  rankTitle: string;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawEightPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  strokeStyle: string,
  lineWidth = 2
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;

  // Square 1
  ctx.strokeRect(-size / 2, -size / 2, size, size);
  // Square 2 rotated 45 deg
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-size / 2, -size / 2, size, size);
  ctx.restore();
}

export async function downloadCertificatePng(params: CertificateDownloadParams): Promise<void> {
  const { profile, score, maxScore, accuracy, categoryId, categoryName: passedCatName, language, rankTitle } = params;
  const t = UI_TEXT[language];

  const width = 1600;
  const height = 1130;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background warm parchment
  ctx.fillStyle = '#FBF9F4';
  ctx.fillRect(0, 0, width, height);

  // Subtle corner radial tint
  const grad = ctx.createRadialGradient(width / 2, height / 2, 100, width / 2, height / 2, 850);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
  grad.addColorStop(1, 'rgba(229, 223, 210, 0.45)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Outer emerald frame
  ctx.strokeStyle = '#14533C';
  ctx.lineWidth = 10;
  ctx.strokeRect(48, 48, width - 96, height - 96);

  // Inner gold hairline frame
  ctx.strokeStyle = '#B88933';
  ctx.lineWidth = 3;
  ctx.strokeRect(70, 70, width - 140, height - 140);

  // Inner subtle emerald frame
  ctx.strokeStyle = 'rgba(20, 83, 60, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(84, 84, width - 168, height - 168);

  // Corner geometric stars
  const corners = [
    [118, 118],
    [width - 118, 118],
    [118, height - 118],
    [width - 118, height - 118],
  ];
  corners.forEach(([x, y]) => {
    drawEightPointStar(ctx, x, y, 28, '#B88933', 2);
  });

  // Load and draw crest seal at top center
  const sealImg = await loadImage(SEAL_IMAGE_PATH);
  if (sealImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(width / 2, 200, 82, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(sealImg, width / 2 - 84, 116, 168, 168);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(width / 2, 200, 83, 0, Math.PI * 2);
    ctx.strokeStyle = '#B88933';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else {
    drawEightPointStar(ctx, width / 2, 200, 96, '#B88933', 3);
  }

  // Platform Title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#14533C';
  ctx.font = '600 28px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
  ctx.fillText(
    'আলোর পথে সফর · সার্বজনীন জ্ঞানচর্চা',
    width / 2,
    330
  );

  // Certificate Main Title
  ctx.fillStyle = '#17201C';
  ctx.font = '700 58px "Fraunces", "Hind Siliguri", Georgia, serif';
  ctx.fillText(
    'জ্ঞান ও নৈতিকতা সম্মাননা সনদ',
    width / 2,
    405
  );

  // Thin gold divider
  ctx.strokeStyle = '#B88933';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 180, 435);
  ctx.lineTo(width / 2 + 180, 435);
  ctx.stroke();

  // Certify intro line
  ctx.fillStyle = '#4A5751';
  ctx.font = '400 28px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
  ctx.fillText(t.certLine1, width / 2, 495);

  // Recipient Name
  const displayName = profile.name.trim() || t.guestNameDefault;
  ctx.fillStyle = '#14533C';
  ctx.font = '700 64px "Fraunces", "Hind Siliguri", Georgia, serif';
  ctx.fillText(displayName, width / 2, 578);

  // Institution & Age subtitle
  const subParts: string[] = [];
  if (profile.institution.trim()) subParts.push(profile.institution.trim());
  if (profile.age.trim()) {
    subParts.push(`বয়স/স্তর: ${profile.age.trim()}`);
  }
  if (subParts.length > 0) {
    ctx.fillStyle = '#4A5751';
    ctx.font = '500 25px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
    ctx.fillText(subParts.join('  ·  '), width / 2, 626);
  }

  // Body description
  ctx.fillStyle = '#2B3631';
  ctx.font = '400 27px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
  ctx.fillText(t.certLine2, width / 2, 695);

  const categoryName =
    passedCatName ||
    (categoryId === 'all'
      ? t.allCategories
      : CATEGORIES.find((c) => c.id === categoryId)?.bn.name ?? categoryId);

  ctx.fillStyle = '#14533C';
  ctx.font = '600 26px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
  ctx.fillText(
    `বিষয়: ${categoryName}  ·  অর্জিত স্তর: ${rankTitle}`,
    width / 2,
    744
  );

  // Metrics Box
  const boxY = 788;
  const boxW = 920;
  const boxH = 110;
  const boxX = (width - boxW) / 2;

  ctx.fillStyle = '#F2EFE8';
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = '#D6CEBE';
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  // 3 Metrics inside box
  const dateStr = new Intl.DateTimeFormat('bn-BD', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const cols = [
    {
      label: t.finalScore,
      value: `${score} / ${maxScore}`,
    },
    {
      label: t.accuracyLabel,
      value: `${accuracy}%`,
    },
    {
      label: 'তারিখ',
      value: dateStr,
    },
  ];

  cols.forEach((col, i) => {
    const cx = boxX + (boxW / 3) * (i + 0.5);
    ctx.fillStyle = '#5C6963';
    ctx.font = '500 20px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
    ctx.fillText(col.label, cx, boxY + 40);

    ctx.fillStyle = '#17201C';
    ctx.font = '700 30px "IBM Plex Mono", "Hind Siliguri", monospace';
    ctx.fillText(col.value, cx, boxY + 82);
  });

  // Footer blessing & attribution
  ctx.fillStyle = '#5C6963';
  ctx.font = 'italic 24px "Fraunces", "Hind Siliguri", Georgia, serif';
  ctx.fillText(t.certFooterBlessing, width / 2, 975);

  ctx.fillStyle = '#7A857F';
  ctx.font = '500 19px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
  ctx.fillText('আলোর পথে সফর · সার্বজনীন উন্মুক্ত জ্ঞানচর্চা · @RSTSBD', width / 2, 1025);

  // Trigger download
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  const safeName = displayName.replace(/[^a-zA-Z0-9\u0980-\u09FF_-]+/g, '_');
  link.download = `alor-pothe-sofor-${safeName}.png`;
  link.href = dataUrl;
  link.click();
}
