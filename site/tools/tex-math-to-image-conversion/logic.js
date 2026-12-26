// Pure helpers for the TeX → image tool (no DOM), so they can be tested in Node.

export const SAMPLES = [
  'e^{i\\pi }+1=0',
  'E=mc^2',
  '{ \\partial^2 u \\over \\partial t^2 } = c^2 \\nabla^2 u ',
  ' u(x,t) = \\int_{-\\infty}^\\infty s(\\omega) u_\\omega(x,t) d\\omega ',
  '{\\frac {1}{81{\\sqrt {\\pi }}}}\\left({\\frac {Z}{a_{0}}}\\right)^{\\frac {3}{2}}\\left(6-{\\frac {Zr}{a_{0}}}\\right){\\frac {Zr}{a_{0}}}e^{-\\textstyle {\\frac {Zr}{3a_{0}}}}\\sin \\theta e^{\\pm i\\phi }',
  '\\frac{\\partial}{\\partial\\theta}\\frac{1}{\\lvert\\mathcal{Y}_j\\rvert}\\sum_{y_i\\in\\mathcal{Y}_j}\\mathcal{L}\\left(f_{\\theta,j}(x_i),y_i\\right)',
  '\\sum _{n=0}^{\\infty }{\\frac {f^{(n)}(a)}{n!}}\\,(x-a)^{n}',
];

// MathJax sizes its SVGs in ex. One ex is half the font size (MathJax's default ex/em ratio).
export function exToPx(value, fontSize) {
  const m = /^([\d.]+)ex$/.exec(String(value).trim());
  if (!m) throw new Error(`unexpected SVG size "${value}"`);
  return (Number(m[1]) * fontSize) / 2;
}

/**
 * Encodes RGBA pixels (e.g. canvas ImageData.data) as a 24-bit uncompressed Windows bitmap.
 * Transparent pixels are composited onto the given background color.
 */
export function encodeBmp(rgba, width, height, background = [255, 255, 255]) {
  const rowSize = Math.ceil((width * 3) / 4) * 4; // rows are padded to multiples of 4 bytes
  const imageSize = rowSize * height;
  const buf = new Uint8Array(54 + imageSize);
  const view = new DataView(buf.buffer);
  // BITMAPFILEHEADER
  buf[0] = 0x42; buf[1] = 0x4d; // "BM"
  view.setUint32(2, buf.length, true);
  view.setUint32(10, 54, true); // pixel data offset
  // BITMAPINFOHEADER
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true); // positive: bottom-up rows
  view.setUint16(26, 1, true); // planes
  view.setUint16(28, 24, true); // bits per pixel
  view.setUint32(34, imageSize, true);
  view.setInt32(38, 2835, true); // 72 dpi
  view.setInt32(42, 2835, true);
  for (let y = 0; y < height; y++) {
    const row = 54 + (height - 1 - y) * rowSize;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const a = rgba[i + 3] / 255;
      const o = row + x * 3;
      buf[o] = Math.round(rgba[i + 2] * a + background[2] * (1 - a)); // B
      buf[o + 1] = Math.round(rgba[i + 1] * a + background[1] * (1 - a)); // G
      buf[o + 2] = Math.round(rgba[i] * a + background[0] * (1 - a)); // R
    }
  }
  return buf;
}
