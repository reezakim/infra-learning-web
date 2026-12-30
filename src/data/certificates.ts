import type { ImageMetadata } from 'astro';
import linux from '../assets/badge-lfs101.png';
import network from '../assets/badge-networking-basics.png';

interface Certificate {
  name: string;
  issuer: string;
  date: string;
  text: string;
  /** Public proof. Leave out when there is none. */
  href?: string;
  badge?: ImageMetadata;
}

export const certificates: Certificate[] = [
  {
    name: 'LFS101: Introduction to Linux',
    issuer: 'The Linux Foundation',
    date: '5 Desember 2026',
    text: 'Distribusi Linux, command line, jaringan, skrip dasar, dan keamanan lokal. Badge ini terbit setelah lulus ujian akhir.',
    href: 'https://www.credly.com/badges/885411fe-9fab-439e-b1b1-976bd6f34d6b',
    badge: linux,
  },
  {
    name: 'Networking Basics',
    issuer: 'Cisco',
    date: '5 Desember 2026',
    text: 'Jenis jaringan dan kabel, pengalamatan IP, cara data dikirim, dan praktik di Cisco Packet Tracer.',
    href: 'https://www.credly.com/badges/cb931f80-db10-48c1-b25c-224578c9aa94',
    badge: network,
  },
  {
    name: 'AWS Cloud Practitioner Essentials',
    issuer: 'Amazon Web Services',
    date: 'Desember 2026',
    text: 'Sertifikat penyelesaian kelas dasar cloud. Ini kelasnya, bukan ujian AWS Certified Cloud Practitioner.',
  },
];
