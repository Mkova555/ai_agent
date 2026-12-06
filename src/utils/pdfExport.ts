import { jsPDF } from 'jspdf';
import type { SchematicSpec } from '../types/assistant';
import { schematicDefaultTitle } from './sidurisParser';

function slugifyFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'dokument'
  );
}

async function svgElementToCanvas(svgEl: SVGSVGElement): Promise<HTMLCanvasElement> {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

  // Force crisp print ink colors regardless of dark mode
  clone.style.color = '#101829';
  clone.querySelectorAll('[stroke="currentColor"]').forEach((el) => {
    el.setAttribute('stroke', '#101829');
  });
  clone.querySelectorAll('[fill="currentColor"]').forEach((el) => {
    el.setAttribute('fill', '#101829');
  });

  const viewBox = clone.getAttribute('viewBox')?.split(/\s+/).map(Number);
  const w = viewBox && viewBox.length === 4 ? viewBox[2] : 420;
  const h = viewBox && viewBox.length === 4 ? viewBox[3] : 180;
  clone.setAttribute('width', String(w));
  clone.setAttribute('height', String(h));

  const svgXml = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([svgXml], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Neuspješna pretvorba SVG sheme.'));
      image.src = url;
    });

    const scale = 2.5;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

function createA4SheetCanvas(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  // 1240 x 1754 px ≈ 150 DPI A4 sheet with crisp browser font support for Croatian diacritics
  const canvas = document.createElement('canvas');
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return { canvas, ctx };
}

function drawSheetHeader(
  ctx: CanvasRenderingContext2D,
  title: string,
  subtitle: string
): number {
  const margin = 84;
  ctx.fillStyle = '#0e63e6';
  ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SIDURIS · TEHNIČKI LIST I RJEŠENJE', margin, 82);

  ctx.fillStyle = '#101829';
  ctx.font = '700 34px "Outfit", "Plus Jakarta Sans", system-ui, sans-serif';
  const titleLines = wrapCanvasText(ctx, title, 1240 - margin * 2);
  let y = 132;
  for (const line of titleLines) {
    ctx.fillText(line, margin, y);
    y += 42;
  }

  ctx.fillStyle = '#5b7175';
  ctx.font = '400 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(subtitle, margin, y + 4);
  y += 26;

  ctx.strokeStyle = '#cfd9da';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(margin, y);
  ctx.lineTo(1240 - margin, y);
  ctx.stroke();

  return y + 38;
}

export async function exportSchematicAsPdf(
  spec: SchematicSpec,
  metrics: string[],
  containerEl?: HTMLElement | null
): Promise<void> {
  const title = schematicDefaultTitle(spec);
  const { canvas, ctx } = createA4SheetCanvas();
  const margin = 84;
  let y = drawSheetHeader(
    ctx,
    title,
    `Siduris · Elektronička shema i proračun · ${new Date().toLocaleDateString('hr-HR')}`
  );

  // Metrics box
  ctx.fillStyle = '#f3f6f6';
  ctx.strokeStyle = '#cfd9da';
  ctx.lineWidth = 1.5;
  const boxH = 44 + metrics.length * 32;
  ctx.fillRect(margin, y, 1240 - margin * 2, boxH);
  ctx.strokeRect(margin, y, 1240 - margin * 2, boxH);

  ctx.fillStyle = '#0e63e6';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  let my = y + 36;
  for (const metric of metrics) {
    ctx.fillText(`• ${metric}`, margin + 22, my);
    my += 32;
  }
  y += boxH + 36;

  // Render SVG schematic + Bode plot if available
  const svgs = containerEl ? Array.from(containerEl.querySelectorAll('svg')) : [];
  for (const svg of svgs) {
    const svgCanvas = await svgElementToCanvas(svg);
    const maxW = 1240 - margin * 2;
    const ratio = Math.min(maxW / svgCanvas.width, 520 / svgCanvas.height);
    const drawW = svgCanvas.width * ratio;
    const drawH = svgCanvas.height * ratio;

    ctx.strokeStyle = '#cfd9da';
    ctx.strokeRect(margin, y, maxW, drawH + 32);
    ctx.drawImage(svgCanvas, margin + (maxW - drawW) / 2, y + 16, drawW, drawH);
    y += drawH + 56;
  }

  // Footer
  ctx.fillStyle = '#7f9497';
  ctx.font = '400 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Pripremljeno za ispis i radni stol · Siduris',
    margin,
    1754 - 54
  );

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const imgData = canvas.toDataURL('image/png');
  doc.addImage(imgData, 'PNG', 0, 0, 595.28, 841.89);
  doc.save(`siduris-shema-${slugifyFilename(title)}.pdf`);
}

export async function exportSolutionSheetAsPdf(
  title: string,
  plainTextContent: string,
  containerEl?: HTMLElement | null
): Promise<void> {
  const margin = 84;
  const maxTextW = 1240 - margin * 2;
  const bottomLimit = 1660;

  const pages: HTMLCanvasElement[] = [];
  let current = createA4SheetCanvas();
  pages.push(current.canvas);
  let y = drawSheetHeader(
    current.ctx,
    title || 'Rješenje i tehničke upute',
    `Siduris · Rješenje na papiru · ${new Date().toLocaleString('hr-HR')}`
  );

  const ensureSpace = (neededH: number) => {
    if (y + neededH > bottomLimit) {
      current = createA4SheetCanvas();
      pages.push(current.canvas);
      y = 92;
    }
  };

  // Strip fenced json syntax markers so paper printout reads cleanly
  const cleanText = plainTextContent
    .replace(/```siduris-schematic[\s\S]*?```/g, '[Interaktivna shema priložena ispod]')
    .replace(/```siduris-calc\s*\n([\s\S]*?)```/g, (_m, jsonStr: string) => {
      try {
        const obj = JSON.parse(jsonStr.trim()) as {
          title?: string;
          formula?: string;
          steps?: string[];
          result?: string;
          recommendation?: string;
        };
        const lines = [
          `IZRAČUN: ${obj.title || ''}`,
          obj.formula ? `Formula: ${obj.formula}` : '',
          ...(Array.isArray(obj.steps) ? obj.steps.map((s) => `  - ${s}`) : []),
          obj.result ? `Rezultat: ${obj.result}` : '',
          obj.recommendation ? `Preporuka: ${obj.recommendation}` : '',
        ].filter(Boolean);
        return lines.join('\n');
      } catch {
        return jsonStr;
      }
    })
    .replace(/\*\*/g, '');

  const paragraphs = cleanText.split('\n');
  for (const rawLine of paragraphs) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      y += 14;
      continue;
    }
    const isHeading =
      trimmed.startsWith('#') || trimmed.startsWith('IZRAČUN:');
    const displayLine = trimmed.replace(/^#{1,3}\s+/, '');
    current.ctx.font = isHeading
      ? '700 23px "Plus Jakarta Sans", system-ui, sans-serif'
      : '400 20px "Plus Jakarta Sans", system-ui, sans-serif';
    current.ctx.fillStyle = isHeading ? '#0e63e6' : '#101829';

    const wrapped = wrapCanvasText(current.ctx, displayLine, maxTextW);
    ensureSpace(wrapped.length * 30 + 12);
    for (const line of wrapped) {
      current.ctx.fillText(line, margin, y);
      y += 30;
    }
    if (isHeading) y += 4;
  }

  // Embed any SVG schematics at the bottom cleanly
  const svgs = containerEl ? Array.from(containerEl.querySelectorAll('svg')) : [];
  for (const svg of svgs) {
    const svgCanvas = await svgElementToCanvas(svg);
    const ratio = Math.min(maxTextW / svgCanvas.width, 420 / svgCanvas.height);
    const drawW = svgCanvas.width * ratio;
    const drawH = svgCanvas.height * ratio;
    ensureSpace(drawH + 52);
    current.ctx.strokeStyle = '#cfd9da';
    current.ctx.strokeRect(margin, y + 8, maxTextW, drawH + 24);
    current.ctx.drawImage(
      svgCanvas,
      margin + (maxTextW - drawW) / 2,
      y + 20,
      drawW,
      drawH
    );
    y += drawH + 44;
  }

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  pages.forEach((pgCanvas, idx) => {
    if (idx > 0) pdf.addPage();
    pdf.addImage(pgCanvas.toDataURL('image/png'), 'PNG', 0, 0, 595.28, 841.89);
  });
  pdf.save(`siduris-rjesenje-${slugifyFilename(title)}.pdf`);
}
