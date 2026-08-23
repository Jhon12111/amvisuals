# AM Visuals — Ashik Mahmud Portfolio

A 3D, cinematic, fully-customizable video-editing portfolio with a built-in dashboard.
No build tools, no database — pure static HTML/CSS/JS. Host it **anywhere**.

## ✨ Features
- **3D animated background** — morphing glass blob + particle field (Three.js), reacts to your mouse and theme.
- **Analog TV intro** — an old CRT TV powers on and plays your YouTube intro when a visitor enters.
- **Glassmorphism UI** with glowing gradient accents and scroll reveal animations.
- **Two color themes** — *Violet Glow* (purple + blue + black) and *Gold Glow* (yellow + amber + black). Visitors can toggle live.
- **Full dashboard** (`/dashboard.html`) to edit everything — profile, photo, videos, services, stats, contact, theme, intro — with **no coding**.
- **Publish workflow** — the dashboard exports an updated `content.js`; replace that one file on your host to go live.

## 📁 Structure
```
amvisuals/
├── index.html        → the portfolio
├── dashboard.html    → the admin panel (PIN protected)
├── css/style.css
├── js/
│   ├── content.js    → all your content lives here (the "database")
│   ├── scene.js      → 3D background
│   ├── main.js       → site logic
│   └── dashboard.js  → dashboard logic
└── vercel.json
```

## 🚀 Run locally
Because it uses ES features + fonts, run it through a tiny server (not file://):
```bash
npx serve amvisuals
```
Then open the printed URL. Or use VS Code "Live Server".

## ☁️ Deploy

### Vercel (recommended)
1. Push this folder to GitHub (or drag-drop on vercel.com).
2. Import the repo — **no build command**, framework = *Other*.
3. Deploy. Rename the project to get `amvisuals.vercel.app`.

### Any other host (Netlify / cPanel / GitHub Pages / Hostinger…)
Just upload the whole `amvisuals` folder. It's plain static files — it works everywhere.

## 🎛️ Using the Dashboard
1. Open `yoursite.com/dashboard.html`
2. Enter the PIN (default: **amv** — change it in the Publish tab).
3. Edit anything — it saves in your browser instantly (live preview via the "Preview Site" button).
4. When happy, go to **Publish → Download updated content.js**.
5. Upload that `content.js` into your host's `js/` folder, replacing the old one.
6. Every visitor now sees your changes. ✅

### Adding videos
Paste a full YouTube link (e.g. `https://youtu.be/abc123`) — the ID and thumbnail are handled automatically.

## 🔧 Custom domain
Point `amvisuals.com` at Vercel (Project → Settings → Domains) or your host's DNS.

---
Built for **Ashik Mahmud** · Talking Head · Long Form · Faceless Documentary
