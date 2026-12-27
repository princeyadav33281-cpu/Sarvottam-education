import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sarvottam.education',
  appName: 'SARVOTTAM EDUCATION',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    backgroundColor: '#F5F8FF',
    allowMixedContent: false
  }
};

export default config;
