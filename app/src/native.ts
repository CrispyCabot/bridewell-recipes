import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';

export const isAndroidApp = Capacitor.isNativePlatform();

export async function openExternal(url: string): Promise<void> {
  if (isAndroidApp) await Browser.open({ url });
  else window.open(url, '_blank', 'noopener');
}
