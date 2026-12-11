export interface OAuthCodeItem {
  memberId: string;
  redirectUri: string;
  codeChallenge: string;
  expiresAt: string;
  ttl: number;
}
