import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.myapp.local',
  appName: 'MyReactApp',
  webDir: 'build',
  server: {
    url: 'https://messa.work.gd'
  }
};

export default config;