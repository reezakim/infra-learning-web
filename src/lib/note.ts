/** The shape of a note, and the rules for saving one. No database code here, so it is easy to test. */

export const SECTIONS = [
  { key: 'goal', id: 'tujuan', title: 'Tujuan', empty: 'Bagian ini menjelaskan apa yang ingin dicapai.' },
  { key: 'environment', id: 'lingkungan', title: 'Lingkungan', empty: 'Bagian ini berisi sistem dan perangkat yang dipakai.' },
  { key: 'steps', id: 'langkah', title: 'Langkah', empty: 'Bagian ini berisi perintah dan alasannya.' },
  {
    key: 'problems',
    id: 'kendala',
    title: 'Kendala dan solusi',
    empty: 'Bagian ini diisi setelah pengujian: apa yang gagal, dugaan awalnya, dan bagaimana akar masalahnya ditemukan.',
  },
  { key: 'lessons', id: 'pelajaran', title: 'Yang saya pelajari', empty: 'Bagian ini diisi setelah eksperimen selesai.' },
  { key: 'next', id: 'berikutnya', title: 'Perbaikan berikutnya', empty: 'Bagian ini diisi setelah hasil lab dievaluasi.' },
] as const;

export type SectionKey = (typeof SECTIONS)[number]['key'];
/** `gist` is the one-sentence version, `text` is Markdown or the HTML made from it. */
export type Body = Partial<Record<SectionKey, { gist: string; text: string }>>;

export const ACCENTS = {
  hijau: { name: 'Hijau', head: '#0c6b3d', on: '#ffffff', wire: '#0c8a4c' },
  biru: { name: 'Biru', head: '#1a4fc0', on: '#ffffff', wire: '#1f5fe0' },
  oranye: { name: 'Oranye', head: '#ffb27d', on: '#2a0f1c', wire: '#ff7d1f' },
  cokelat: { name: 'Cokelat', head: '#69391d', on: '#ffffff', wire: '#7a4424' },
} as const;
export type Accent = keyof typeof ACCENTS;
export type Status = 'draf' | 'rencana' | 'terbit';

export interface Draft {
  title: string;
  slug: string;
  description: string;
  accent: Accent;
  body: Body;
}

const LIMITS = { title: 80, slug: 80, description: 200, gist: 240, text: 20_000 };
/** Used by redirects in public/_redirects. */
const RESERVED = ['linux'];

export const toSlug = (title: string) =>
  title
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, LIMITS.slug)
    .replace(/^-+|-+$/g, '');

/** Which sections have content. The count is always computed, never typed by hand. */
export const filledFlags = (body: Body) => SECTIONS.map(({ key }) => (body[key]?.text ? '1' : '0')).join('');
export const flagsToList = (flags: string) => [...flags].map((flag) => flag === '1');

export function readDraft(form: FormData): Draft {
  const text = (name: string) => String(form.get(name) ?? '').replace(/\r\n/g, '\n').trim();
  const body: Body = {};
  for (const { key } of SECTIONS) {
    const section = { gist: text(`${key}.gist`), text: text(`${key}.text`) };
    if (section.gist || section.text) body[key] = section;
  }
  const accent = text('accent');
  return {
    title: text('title'),
    slug: text('slug') || toSlug(text('title')),
    description: text('description'),
    accent: Object.hasOwn(ACCENTS, accent) ? (accent as Accent) : 'hijau',
    body,
  };
}

/** Problems with a draft, by field name. Publishing asks for more than saving. */
export function checkDraft(draft: Draft, target: Status): Record<string, string> {
  const errors: Record<string, string> = {};
  const tooLong = (name: string, value: string, max: number) => {
    if (value.length > max) errors[name] = `Terlalu panjang: ${value.length} dari maksimal ${max} karakter.`;
  };
  if (!draft.title) errors.title = 'Judul belum diisi.';
  tooLong('title', draft.title, LIMITS.title);
  tooLong('description', draft.description, LIMITS.description);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(draft.slug)) errors.slug = 'Pakai huruf kecil, angka, dan tanda hubung. Contoh: hardening-ssh.';
  else if (RESERVED.includes(draft.slug)) errors.slug = 'Alamat ini sudah dipakai untuk pengalihan lama.';
  tooLong('slug', draft.slug, LIMITS.slug);

  let total = 0;
  for (const { key } of SECTIONS) {
    const section = draft.body[key];
    if (!section) continue;
    total += section.text.length;
    tooLong(`${key}.gist`, section.gist, LIMITS.gist);
    if (target === 'terbit' && section.text && !section.gist) errors[`${key}.gist`] = 'Isi versi ringkasnya, satu kalimat saja.';
    if (target === 'terbit' && section.gist && !section.text) errors[`${key}.text`] = 'Bagian ini baru punya versi ringkas.';
  }
  // Markdown is turned into HTML inside the free 10 ms CPU limit, so the total size is capped.
  if (total > LIMITS.text) errors.form = `Catatan terlalu panjang: ${total} dari maksimal ${LIMITS.text} karakter. Pecah jadi dua catatan.`;
  if (target !== 'draf' && !draft.description) errors.description = 'Ringkasan belum diisi. Teks ini tampil di daftar dan hasil pencarian.';
  if (target === 'terbit' && !draft.body.goal?.text) errors['goal.text'] = 'Tujuan wajib ada sebelum catatan diterbitkan.';
  return errors;
}
