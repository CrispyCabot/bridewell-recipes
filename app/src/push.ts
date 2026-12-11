import type { PluginListenerHandle } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { api } from './api/client.js';
import { isAndroidApp } from './native.js';

export const phoneNotificationsBuiltIn = isAndroidApp && import.meta.env.VITE_PUSH_ENABLED === 'true';

const KEY = 'br.pushToken';

export async function registerPhone(): Promise<'registered' | 'denied'> {
  let { receive } = await PushNotifications.checkPermissions();
  if (receive === 'prompt' || receive === 'prompt-with-rationale') ({ receive } = await PushNotifications.requestPermissions());
  if (receive !== 'granted') return 'denied';

  const listeners: Promise<PluginListenerHandle>[] = [];
  const token = await new Promise<string>((resolve, reject) => {
    listeners.push(PushNotifications.addListener('registration', ({ value }) => resolve(value)));
    listeners.push(PushNotifications.addListener('registrationError', ({ error }) => reject(new Error(error))));
    void PushNotifications.register();
  }).finally(() => listeners.forEach((l) => void l.then((h) => h.remove())));

  await api('/me/push-token', { method: 'PUT', body: { token } });
  window.localStorage.setItem(KEY, token);
  return 'registered';
}

export async function forgetPhone(): Promise<void> {
  const token = window.localStorage.getItem(KEY);
  if (!phoneNotificationsBuiltIn || token === null) return;
  await api('/me/push-token', { method: 'DELETE', body: { token } });
  window.localStorage.removeItem(KEY);
}

export function onNotificationTap(goTo: (path: string) => void): () => void {
  if (!phoneNotificationsBuiltIn) return () => undefined;
  const listener = PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
    const path = (notification.data as { path?: unknown } | undefined)?.path;
    if (typeof path === 'string' && path.startsWith('/')) goTo(path);
  });
  return () => void listener.then((l) => l.remove());
}
