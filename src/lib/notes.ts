import type { CollectionEntry } from 'astro:content';

type Note = CollectionEntry<'learning'>['data'];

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

/** Which sections have content. The count is always computed, never typed by hand. */
export const filledSections = (note: Note) => SECTIONS.map((section) => Boolean(note[section.key]));

/** Topics planned but not written yet. */
export const PLANNED = [
  { title: 'Linux Foundation', text: 'Konsep dasar OS, CLI, hierarki direktori, dan manajemen proses.' },
  { title: 'Basic Networking', text: 'Konfigurasi interface, IP addressing, routing, dan inspeksi DNS.' },
  { title: 'SSH & Remote Access', text: 'Autentikasi kunci, konfigurasi SSH, dan port forwarding.' },
  { title: 'File Permissions', text: 'Hak akses rwx, ownership, umask, SUID, SGID, dan ACL.' },
  { title: 'Web Server', text: 'Instalasi Nginx atau Apache, virtual host, SSL, dan reverse proxy.' },
  { title: 'Server Hardening', text: 'Firewall UFW, Fail2ban, menutup login root lewat SSH, dan audit sistem.' },
];
