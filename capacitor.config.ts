import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.myapp.local',
  appName: 'Messager',
  webDir: 'build',
  server: {
    url: 'https://messa.work.gd',
    cleartext: true
  }
};

export default config;
