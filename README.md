# Panduan Install OpenCode — Termux, Windows CMD, macOS

Website statis (HTML, CSS, JavaScript) berisi tutorial install OpenCode V2 untuk tiga platform:

- **Termux (Android)** — build native komunitas dan alternatif proot Ubuntu.
- **Windows CMD** — npm resmi dan zip standalone.
- **macOS** — installer curl resmi, Homebrew, dan zip standalone.

## Cara membuka

Langsung buka `index.html` di browser:

```bash
open index.html
```

Atau jalankan server lokal (disarankan agar clipboard dan font bekerja optimal):

```bash
cd opencode-tutorial
python3 -m http.server 8000
```

Lalu buka <http://localhost:8000>.

## Fitur

- Tab platform dengan deep link (`#termux`, `#windows`, `#macos`).
- Tombol salin perintah di semua code block.
- Penanda langkah selesai + progress ring, tersimpan di `localStorage`.
- Pilihan tema gelap/terang, responsif di mobile.
- Troubleshooting dan FAQ.
- Terminal animasi di hero.

## Struktur

```text
opencode-tutorial/
├── index.html   # markup & seluruh konten tutorial
├── styles.css   # desain, tema, dan responsive layout
├── script.js    # tab, copy, progress, tema, animasi terminal
├── favicon.svg
├── README.md
├── translations.en.json
├── assets/      # gambar tambahan
│   └── opencode-readme.svg
└── downloads/   # paket siap unduh
    └── opencode-tutorial.zip
```

Tombol **Download ZIP** di header mengunduh `downloads/opencode-tutorial.zip`; isi ZIP berada dalam satu folder `opencode-tutorial/` dan tidak memasukkan folder `downloads/`.

## Sumber perintah

- Dokumentasi resmi OpenCode V2: <https://opencode.ai/docs/>
- Installer resmi: <https://opencode.ai/v2/install>
- Paket npm: <https://www.npmjs.com/package/@opencode/cli>
- Build native Termux (komunitas): <https://github.com/Hope2333/opencode-termux>
- proot-distro: <https://github.com/termux/proot-distro>

## Catatan

Situs ini bukan situs resmi OpenCode dan tidak berafiliasi dengan Anomaly. Dukungan Termux masih berupa jalur komunitas/proot per November 2026. Periksa dokumentasi resmi sebelum menjalankan perintah installer pihak ketiga.

## Bahasa

Gunakan tombol **ID / EN** di header untuk mengganti bahasa Indonesia/Inggris. Pilihan disimpan di `localStorage` key `oc-lang`, `html[lang]` diubah, dan transisi pudar/halus dijalankan. Tanpa JavaScript, situs tetap berbahasa Indonesia. File terjemahan statis: `translations.en.json`.

Download page: `download.html`.
