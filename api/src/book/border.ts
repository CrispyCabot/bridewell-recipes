import type { BookBorder } from '@br/shared';

type Node = Record<string, unknown> | string | Node[];
type PageSize = { width: number; height: number };

// Printers ask that nothing important sits within 0.5 in of the trimmed edge.
export const BORDER_INSET = 36;
const CORNER = 46;
const FLOURISH_WIDTH = 300;

export function pageMarginsFor(border: BookBorder): [number, number, number, number] {
  return border === 'flourish' ? [60, 72, 60, 96] : [60, 60, 60, 60];
}

function flourishSvg(color: string): string {
  const half = 'M158,15 C170,15 176,6 186,6 C196,6 198,19 190,20 C182,21 181,11 191,10 C205,8 214,19 232,16 C252,13 266,10 298,15';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="30" viewBox="0 0 300 30"><g fill="none" stroke="${color}" stroke-width="1.3" stroke-linecap="round"><path d="${half}"/><path d="${half}" transform="translate(300,0) scale(-1,1)"/><path d="M150,9 C154,12 154,18 150,21 C146,18 146,12 150,9 Z" fill="${color}"/></g></svg>`;
}

function swirlCornerSvg(color: string, transform: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="70" height="70" viewBox="0 0 70 70"><g transform="${transform}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round"><path d="M2,68 L2,24 C2,11 11,2 24,2 L68,2"/><path d="M12,50 C12,26 26,12 50,12"/><path d="M50,12 C58,12 60,21 54,23 C49,25 46,19 50,17"/><path d="M12,50 C12,58 21,60 23,54 C25,49 19,46 17,50"/></g></svg>`;
}

export function pageBorder(border: BookBorder, color: string, size: PageSize): Node {
  const inset = BORDER_INSET;
  const w = size.width - inset * 2;
  const h = size.height - inset * 2;
  const rect = (pad: number, lineWidth: number, extra: Record<string, unknown> = {}) =>
    ({ type: 'rect', x: inset + pad, y: inset + pad, w: w - pad * 2, h: h - pad * 2, lineWidth, lineColor: color, ...extra });
  const [l, t, r, b] = [inset, inset, size.width - inset, size.height - inset];

  if (border === 'line') return { canvas: [rect(0, 1)] };
  if (border === 'double') return { canvas: [rect(0, 1.5), rect(5, 0.75)] };
  if (border === 'rounded') return { canvas: [rect(0, 1.25, { r: 18 })] };
  if (border === 'dashed') return { canvas: [rect(0, 1, { dash: { length: 6, space: 4 } })] };
  if (border === 'corners') {
    const len = 50;
    const line = (x1: number, y1: number, x2: number, y2: number) => ({ type: 'line', x1, y1, x2, y2, lineWidth: 2, lineColor: color });
    return {
      canvas: [
        line(l, t, l + len, t), line(l, t, l, t + len),
        line(r, t, r - len, t), line(r, t, r, t + len),
        line(l, b, l + len, b), line(l, b, l, b - len),
        line(r, b, r - len, b), line(r, b, r, b - len),
      ],
    };
  }
  if (border === 'swirlCorners') {
    const corners: [string, number, number][] = [
      ['', l, t],
      ['translate(70,0) scale(-1,1)', r - CORNER, t],
      ['translate(0,70) scale(1,-1)', l, b - CORNER],
      ['translate(70,70) scale(-1,-1)', r - CORNER, b - CORNER],
    ];
    return corners.map(([transform, x, y]) => ({ svg: swirlCornerSvg(color, transform), width: CORNER, absolutePosition: { x, y } }));
  }
  if (border === 'flourish') {
    const x = size.width / 2 - FLOURISH_WIDTH / 2;
    return [
      { svg: flourishSvg(color), width: FLOURISH_WIDTH, absolutePosition: { x, y: inset - 2 } },
      { svg: flourishSvg(color), width: FLOURISH_WIDTH, absolutePosition: { x, y: size.height - inset - 28 } },
    ];
  }
  return '';
}
