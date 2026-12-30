import QRCode from "qrcode";

export interface QrDrawing {
  /** Width and height of the code in squares, including the quiet border. */
  size: number;
  /** An SVG path, so each app can draw it without a QR library. */
  path: string;
}

export function drawQr(text: string): QrDrawing {
  const { size, data } = QRCode.create(text, { errorCorrectionLevel: "M" }).modules;
  const border = 4;
  let path = "";
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      if (data[row * size + column]) path += `M${column + border} ${row + border}h1v1h-1z`;
    }
  }
  return { size: size + border * 2, path };
}
