import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

export function QrCode({ text }: { text: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    void QRCode.toDataURL(text, { margin: 1, width: 440 }).then(setSrc);
  }, [text]);
  return src === null ? null : <img className="qr" src={src} alt="QR code for the invite link" />;
}
