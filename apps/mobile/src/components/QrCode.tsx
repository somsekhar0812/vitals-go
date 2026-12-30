import Svg, { Path, Rect } from "react-native-svg";

export interface QrDrawing { size: number; path: string }

export function QrCode({ qr, label }: { qr: QrDrawing; label: string }) {
  return <Svg accessible accessibilityLabel={label} width={250} height={250} viewBox={`0 0 ${qr.size} ${qr.size}`}>
    <Rect width={qr.size} height={qr.size} fill="#FFFFFF" /><Path d={qr.path} fill="#000000" />
  </Svg>;
}
