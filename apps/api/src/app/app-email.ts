// `.invalid` never resolves (RFC 2606), so no message can reach an app account.
export function appEmail(appId: string) {
  return `${appId}@apps.kaneo.invalid`;
}
