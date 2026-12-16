import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ashiuo.starward',
  appName: 'Starward',
  webDir: 'dist',
  backgroundColor: '#040814',
  server: {
    androidScheme: 'https',
    hostname: 'localhost',
  },
  android: {
    backgroundColor: '#040814',
    allowMixedContent: false,
    zoomEnabled: false,
    initialFocus: true,
  },
};

export default config;
