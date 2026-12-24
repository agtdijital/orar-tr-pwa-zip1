# Orar TR — İndirilebilir PWA Paketi

Bu paket **Web2PWA** ile oluşturuldu ve telefon, tablet ve masaüstü bilgisayarlarda kurulabilir uygulama (Progressive Web App) olarak çalışmaya hazırdır.

- **Uygulama Adı:** Orar TR
- **Kısa Ad:** Orar TR
- **Hedef Web Sitesi:** https://www.orar.tr
- **Görünüm Modu:** standalone
- **Yönelim:** any
- **Açılış Modu:** Doğrudan Yönlendirme

## Paket İçeriği
- `index.html` — Kurulum ve başlatma ekranı (tüm cihazlara uyumlu)
- `manifest.webmanifest` & `manifest.json` — W3C PWA uygulama bildirimi
- `sw.js` — Service Worker (çevrimdışı önbellek desteği)
- `offline.html` — İnternet kesildiğinde gösterilen yedek ekran
- `icons/` — 32px'den 512px'e tüm cihaz simgeleri (Apple Touch + Android Maskable dahil)
- `desktop/Windows-Kisayol.url` — Windows masaüstü hızlı kısayolu

## Nasıl Kurulur / Yayınlanır?
1. Bu klasördeki tüm dosyaları herhangi bir HTTPS destekli sunucuya yükleyin (GitHub Pages, Netlify, Vercel veya kendi hostinginiz).
2. Yayınlanan HTTPS adresini açın:
   - **Android (Chrome/Edge):** "Cihaza Uygulama Olarak Yükle" veya menüden **Ana ekrana ekle**.
   - **iPhone / iPad (Safari):** Paylaş simgesi → **Ana Ekrana Ekle**.
   - **Windows / macOS / Linux (Chrome/Edge):** Adres çubuğundaki **Yükle** simgesine tıklayın.