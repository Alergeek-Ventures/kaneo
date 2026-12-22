export const APP_KEY_PREFIX = "kaneo_app_";

export function isAppKey(credential: string) {
  return credential.startsWith(APP_KEY_PREFIX);
}
