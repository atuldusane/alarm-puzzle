import type { ConfigContext, ExpoConfig } from 'expo/config';

// Free (Personal Team) Apple IDs can't sign the Time Sensitive Notifications
// entitlement. Set FREE_SIGNING=1 to drop it for local device builds; release
// builds keep it. On iOS 26+ alarms ring via AlarmKit, which doesn't need it.
export default ({ config }: ConfigContext): ExpoConfig => {
  if (process.env.FREE_SIGNING !== '1') return config as ExpoConfig;

  const entitlements = { ...config.ios?.entitlements };
  delete entitlements['com.apple.developer.usernotifications.time-sensitive'];

  return {
    ...config,
    ios: { ...config.ios, entitlements },
  } as ExpoConfig;
};
