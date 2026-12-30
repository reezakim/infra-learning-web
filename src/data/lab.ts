/** Lab shown on the homepage. It stays static, so the homepage never waits for the database. */
export const lab = {
  href: '/learning/multi-user-server-hardening/',
  title: 'Server multi-user',
  description: 'Lab Ubuntu Server untuk beberapa pengguna di satu server tanpa membagi akses root, memakai grup, SGID, dan sudo seperlunya.',
  steps: [
    {
      title: 'Buat grup kerja',
      why: 'Hak akses diberikan ke grup, bukan ke orang satu per satu, supaya anggota bisa datang dan pergi tanpa mengubah izin.',
      code: 'sudo groupadd sysdevs',
    },
    {
      title: 'Buat akun terpisah',
      why: 'Setiap orang punya akun sendiri tanpa akses root langsung, dan masuk dengan kunci SSH.',
      code: 'sudo useradd -m -g sysdevs -s /bin/bash engineer1',
    },
    {
      title: 'Siapkan folder bersama',
      why: 'Folder ini milik grup, dan file baru di dalamnya otomatis ikut grup yang sama.',
      code: 'sudo mkdir -p /var/projects/sysdevs\nsudo chown -R root:sysdevs /var/projects/sysdevs\nsudo chmod 2775 /var/projects/sysdevs',
    },
    {
      title: 'Beri sudo seperlunya',
      why: 'engineer1 hanya boleh me-restart nginx. Perintah sudo lain ditolak.',
      code: 'echo "engineer1 ALL=(ALL) /usr/bin/systemctl restart nginx" | sudo tee /etc/sudoers.d/engineer1',
    },
  ],
};
