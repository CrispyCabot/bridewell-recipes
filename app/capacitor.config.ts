import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'dev.chrisbridewell.bridewellrecipes',
  appName: 'Bridewell Recipes',
  webDir: 'dist',
  plugins: { PushNotifications: { presentationOptions: ['alert', 'sound'] } },
};

export default config;
