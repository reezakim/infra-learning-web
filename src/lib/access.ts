import { createRemoteJWKSet, jwtVerify } from 'jose';

export interface AccessConfig {
  ACCESS_TEAM?: string;
  ACCESS_AUD?: string;
  ADMIN_EMAIL?: string;
}

const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

/**
 * Checks the token that Cloudflare Access adds after login and returns the admin's email.
 * This is the second lock: Access guards one address, but the same Worker also answers on
 * preview addresses that Access may not cover. Anything missing or wrong means no access.
 */
export async function adminEmail(request: Request, config: AccessConfig): Promise<string | null> {
  const { ACCESS_TEAM, ACCESS_AUD, ADMIN_EMAIL } = clean(config);
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!ACCESS_TEAM || !ACCESS_AUD || !ADMIN_EMAIL || !token) return null;
  try {
    const issuer = new URL(ACCESS_TEAM.includes('://') ? ACCESS_TEAM : `https://${ACCESS_TEAM}`).origin;
    let keys = keySets.get(issuer);
    if (!keys) keySets.set(issuer, (keys = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer))));
    const { payload } = await jwtVerify(token, keys, { issuer, audience: ACCESS_AUD, algorithms: ['RS256'] });
    const email = String(payload.email ?? '').toLowerCase();
    return email && email === ADMIN_EMAIL.toLowerCase() ? email : null;
  } catch (error) {
    // Shown in the Worker's logs, e.g. a wrong ACCESS_AUD gives 'unexpected "aud" claim value'.
    console.warn('Token Access ditolak:', error instanceof Error ? error.message : error);
    return null;
  }
}

/** Names of the settings that are still empty. */
export const missingSettings = (config: AccessConfig) =>
  Object.entries(clean(config)).flatMap(([name, value]) => (value ? [] : [name]));

/** Pasted values often bring a space or a line break along. */
const clean = ({ ACCESS_TEAM = '', ACCESS_AUD = '', ADMIN_EMAIL = '' }: AccessConfig) => ({
  ACCESS_TEAM: ACCESS_TEAM.trim(),
  ACCESS_AUD: ACCESS_AUD.trim(),
  ADMIN_EMAIL: ADMIN_EMAIL.trim(),
});
