import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { SignJWT, exportJWK, generateKeyPair } from 'jose';
import { adminEmail, missingSettings } from '../src/lib/access.ts';
import { renderBody } from '../src/lib/markdown.ts';
import { checkDraft, filledFlags, readDraft, toSlug, type Draft } from '../src/lib/note.ts';

const html = (text: string) => renderBody({ goal: { gist: '', text } }).goal!.text;
const draft = (change: Partial<Draft> = {}): Draft => ({
  title: 'SSH',
  slug: 'ssh',
  description: 'Ringkasan',
  accent: 'hijau',
  body: { goal: { gist: 'Ringkas', text: 'Isi' } },
  ...change,
});

test('HTML and script links typed in Markdown never become HTML', () => {
  assert.doesNotMatch(html('<script>alert(1)</script><img src=x onerror=alert(1)>'), /<script|<img/);
  assert.doesNotMatch(html('[klik](javascript:alert(1))'), /href/);
  assert.doesNotMatch(html('```pin <b>x</b>\n"><script> | <img onerror=1>\n```'), /<script|<img|<b>/);
});

test('pin blocks get unique ids per section', () => {
  const pin = '```pin Kenapa?\n7 | rwx\n5 | r-x\n```';
  const out = html(`${pin}\n\n${pin}`);
  const ids = [...out.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, 8);
  assert.equal(new Set(ids).size, 8);
});

test('filled sections are counted from the text, not from the gist', () => {
  assert.equal(filledFlags({ goal: { gist: '', text: 'a' }, lessons: { gist: 'cuma ringkas', text: '' } }), '100000');
});

test('publishing needs more than saving a draft', () => {
  const empty = draft({ description: '', body: {} });
  assert.deepEqual(checkDraft(empty, 'draf'), {});
  assert.deepEqual(Object.keys(checkDraft(empty, 'terbit')).sort(), ['description', 'goal.text']);
  assert.deepEqual(checkDraft(draft(), 'terbit'), {});
  assert.ok(checkDraft(draft({ body: { goal: { gist: '', text: 'Isi' } } }), 'terbit')['goal.gist']);
});

test('addresses', () => {
  assert.equal(toSlug('SSH & Remote Access!'), 'ssh-remote-access');
  for (const slug of ['', '../admin', 'Besar', 'a--b', 'linux']) assert.ok(checkDraft(draft({ slug }), 'draf').slug, slug);
});

test('forms: unknown colour falls back, line endings are normalised', () => {
  const form = new FormData();
  form.set('title', 'Uji Coba');
  form.set('accent', 'constructor');
  form.set('goal.text', 'a\r\nb');
  const read = readDraft(form);
  assert.deepEqual([read.slug, read.accent, read.body.goal?.text], ['uji-coba', 'hijau', 'a\nb']);
});

const good = await generateKeyPair('RS256');
const other = await generateKeyPair('RS256');
const server = createServer(async (_, res) => res.end(JSON.stringify({ keys: [{ ...(await exportJWK(good.publicKey)), kid: 'k', alg: 'RS256' }] })));
let team = '';
before(async () => {
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  team = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});
after(() => server.close());

test('Access tokens: only the owner, for this app, still valid, signed by Cloudflare', async () => {
  const config = () => ({ ACCESS_TEAM: team, ACCESS_AUD: 'aud', ADMIN_EMAIL: 'Owner@example.com' });
  const ask = async (options: { email?: string; aud?: string; iss?: string; exp?: string; key?: CryptoKey } = {}, conf = config()) => {
    const token = await new SignJWT({ email: options.email ?? 'owner@example.com' })
      .setProtectedHeader({ alg: 'RS256', kid: 'k' })
      .setAudience(options.aud ?? 'aud')
      .setIssuer(options.iss ?? team)
      .setExpirationTime(options.exp ?? '5m')
      .sign(options.key ?? good.privateKey);
    return adminEmail(new Request('http://x/admin/', { headers: { 'Cf-Access-Jwt-Assertion': token } }), conf);
  };
  assert.equal(await ask(), 'owner@example.com');
  assert.equal(await ask({ email: 'lain@example.com' }), null);
  assert.equal(await ask({ aud: 'lain' }), null);
  assert.equal(await ask({ iss: 'https://lain.example' }), null);
  assert.equal(await ask({ exp: '-1m' }), null);
  assert.equal(await ask({ key: other.privateKey }), null);
  assert.equal(await ask({}, { ...config(), ADMIN_EMAIL: '' }), null);
  assert.equal(await ask({}, { ACCESS_TEAM: ` ${team}/ `, ACCESS_AUD: 'aud\n', ADMIN_EMAIL: ' owner@example.com ' }), 'owner@example.com');
  assert.deepEqual(missingSettings({ ACCESS_TEAM: team, ACCESS_AUD: ' ' }), ['ACCESS_AUD', 'ADMIN_EMAIL']);
  assert.equal(await adminEmail(new Request('http://x/admin/'), config()), null);
});
