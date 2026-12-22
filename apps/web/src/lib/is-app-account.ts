// The API gives every app account an address in this reserved domain; see
// apps/api/src/app/app-email.ts.
const APP_EMAIL_DOMAIN = "@apps.kaneo.invalid";

export function isAppAccount(email: string | null | undefined) {
  return Boolean(email?.endsWith(APP_EMAIL_DOMAIN));
}
