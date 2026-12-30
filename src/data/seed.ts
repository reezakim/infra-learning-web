import { toSlug, type Draft } from '../lib/note';
import { lab } from './lab';

/** First content of an empty database: the lab that was already on the site, and the planned topics. */
const digits = `\`\`\`pin Kenapa 2775?
2 | SGID. File baru di folder ini ikut grup sysdevs, bukan grup pembuatnya.
7 | Pemilik (root): baca 4 + tulis 2 + masuk 1.
7 | Grup sysdevs: semua anggota boleh membaca, membuat file, dan masuk ke folder.
5 | Orang lain: baca 4 + masuk 1, tanpa izin menulis.
\`\`\``;

export const firstNote: Draft = {
  title: lab.title,
  slug: 'multi-user-server-hardening',
  description: lab.description,
  accent: 'hijau',
  body: {
    goal: {
      gist: 'Satu server untuk beberapa orang, tanpa membagi akses root.',
      text: `Merancang server Linux multi-user dengan hak akses terisolasi, sudo yang diatur terpusat, dan folder kolaborasi yang terlindungi.

Konsep yang dipakai: user dan group, prinsip hak akses seperlunya, isolasi home directory, umask, SGID, dan sticky bit.`,
    },
    environment: {
      gist: 'Ubuntu Server 24.04 di VMware, 2 CPU, RAM 2 GB.',
      text: `| Bagian | Yang dipakai |
| --- | --- |
| Sistem | Ubuntu Server 24.04 |
| Hypervisor | VMware |
| Sumber daya | 2 CPU, RAM 2 GB |
| Jaringan | Bridged, akses lewat SSH |`,
    },
    steps: {
      gist: 'Buat grup, buat akun terpisah, siapkan folder bersama dengan SGID, lalu beri sudo untuk satu perintah saja.',
      text: lab.steps
        .map(({ title, why, code }) => `### ${title}\n\n${why}\n\n\`\`\`\n${code}\n\`\`\`${code.includes('2775') ? `\n\n${digits}` : ''}`)
        .join('\n\n'),
    },
  },
};

export const plannedTopics: Draft[] = [
  ['Linux Foundation', 'Konsep dasar OS, CLI, hierarki direktori, dan manajemen proses.'],
  ['Basic Networking', 'Konfigurasi interface, IP addressing, routing, dan inspeksi DNS.'],
  ['SSH & Remote Access', 'Autentikasi kunci, konfigurasi SSH, dan port forwarding.'],
  ['File Permissions', 'Hak akses rwx, ownership, umask, SUID, SGID, dan ACL.'],
  ['Web Server', 'Instalasi Nginx atau Apache, virtual host, SSL, dan reverse proxy.'],
  ['Server Hardening', 'Firewall UFW, Fail2ban, menutup login root lewat SSH, dan audit sistem.'],
].map(([title, description]) => ({ title, description, slug: toSlug(title), accent: 'hijau', body: {} }));
