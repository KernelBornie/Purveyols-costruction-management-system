import { DrawingSpec } from './types';
import { jsPDF } from 'jspdf';
import { svg2pdf } from 'svg2pdf.js';

const serializeSvg = (svg: SVGSVGElement): string => {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  return new XMLSerializer().serializeToString(clone);
};

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSVG(svg: SVGSVGElement, name: string) {
  const svgString = serializeSvg(svg);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `${name || 'drawing'}.svg`);
}

export async function downloadPNG(svg: SVGSVGElement, name: string, dpi = 300) {
  const vb = svg.viewBox.baseVal;
  const w = vb.width || svg.clientWidth || 1200;
  const h = vb.height || svg.clientHeight || 800;
  const scale = dpi / 96;

  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const svgString = serializeSvg(svg);
  const img = new Image();
  const url = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgString)));

  await new Promise<void>((resolve, reject) => {
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve();
    };
    img.onerror = reject;
    img.src = url;
  });

  canvas.toBlob((b) => {
    if (b) triggerDownload(b, `${name || 'drawing'}.png`);
  }, 'image/png');
}

export async function downloadPDF(svg: SVGSVGElement, name: string) {
  const vb = svg.viewBox.baseVal;
  const w = vb.width || 1123;
  const h = vb.height || 794;
  const isLandscape = w > h;

  const pdf = new jsPDF({
    orientation: isLandscape ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [w, h],
  });

  await svg2pdf(svg, pdf, {
    x: 0,
    y: 0,
    width: w,
    height: h,
  });

  pdf.save(`${name || 'purveyols-drawing'}.pdf`);
}

/**
 * AutoCAD R12 DXF Writer
 * Generates standards-compliant DXF format directly viewable in AutoCAD, LibreCAD, QCAD, Civil 3D.
 */
export function downloadDXF(spec: DrawingSpec, name: string) {
  const out: string[] = [];
  const g = (code: number, val: string | number) => {
    out.push(String(code));
    out.push(String(val));
  };

  // Header
  g(0, 'SECTION');
  g(2, 'HEADER');
  g(9, '$ACADVER');
  g(1, 'AC1009'); // R12 DXF format
  g(0, 'ENDSEC');

  // Tables
  g(0, 'SECTION');
  g(2, 'TABLES');
  g(0, 'TABLE');
  g(2, 'LAYER');
  g(70, 4);

  // Layers
  const layers = ['BOUNDARY', 'SETBACK', 'STRUCTURE', 'DIMENSIONS', 'ANNOTATION'];
  layers.forEach((layer) => {
    g(0, 'LAYER');
    g(2, layer);
    g(70, 0);
    g(62, 7);
    g(6, 'CONTINUOUS');
  });

  g(0, 'ENDTAB');
  g(0, 'ENDSEC');

  // Entities Section
  g(0, 'SECTION');
  g(2, 'ENTITIES');

  for (const e of spec.entities) {
    if (e.kind === 'polyline') {
      g(0, 'POLYLINE');
      g(8, 'STRUCTURE');
      g(66, 1);
      g(70, e.closed ? 1 : 0);
      for (const [x, y] of e.pts) {
        g(0, 'VERTEX');
        g(8, 'STRUCTURE');
        g(10, x);
        g(20, -y);
        g(30, 0);
      }
      g(0, 'SEQEND');
    } else if (e.kind === 'rect') {
      const p = [
        [e.x, e.y],
        [e.x + e.w, e.y],
        [e.x + e.w, e.y + e.h],
        [e.x, e.y + e.h],
      ];
      g(0, 'POLYLINE');
      g(8, 'STRUCTURE');
      g(66, 1);
      g(70, 1);
      for (const [x, y] of p) {
        g(0, 'VERTEX');
        g(8, 'STRUCTURE');
        g(10, x);
        g(20, -y);
        g(30, 0);
      }
      g(0, 'SEQEND');
    } else if (e.kind === 'circle') {
      g(0, 'CIRCLE');
      g(8, 'STRUCTURE');
      g(10, e.cx);
      g(20, -e.cy);
      g(30, 0);
      g(40, e.r);
    } else if (e.kind === 'text') {
      g(0, 'TEXT');
      g(8, 'ANNOTATION');
      g(10, e.x);
      g(20, -e.y);
      g(30, 0);
      g(40, e.size || 2.5);
      g(1, e.text);
    } else if (e.kind === 'dim') {
      g(0, 'LINE');
      g(8, 'DIMENSIONS');
      g(10, e.from[0]);
      g(20, -e.from[1]);
      g(30, 0);
      g(11, e.to[0]);
      g(21, -e.to[1]);
      g(31, 0);
      if (e.label) {
        g(0, 'TEXT');
        g(8, 'DIMENSIONS');
        g(10, (e.from[0] + e.to[0]) / 2);
        g(20, -(e.from[1] + e.to[1]) / 2 + 2);
        g(30, 0);
        g(40, 2);
        g(1, e.label);
      }
    }
  }

  g(0, 'ENDSEC');
  g(0, 'EOF');

  const dxfContent = out.join('\n');
  const blob = new Blob([dxfContent], { type: 'application/dxf;charset=utf-8' });
  triggerDownload(blob, `${name || 'cad-drawing'}.dxf`);
}
