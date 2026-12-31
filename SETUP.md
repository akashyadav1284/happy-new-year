# Our Universe 2027 — Deployment & Administration Guide

## 1. Where to Add Your Photographs & Media

Place your personal local media files inside the `assets/` folders (protected server-side delivery via `/api/media/[...slug]`; never exposed without authentication):

- **Gallery, Memories & Certificate Photos:** `assets/photos/` and `assets/memories/` (JPG, JPEG, PNG, WEBP)
- **Optional Background Song:** `assets/music/` (MP3 or WAV — if empty, music controls stay hidden gracefully)
- **Optional Cover Art / Gift Art / SFX:** `assets/covers/`, `assets/gifts/`, `assets/backgrounds/`, `assets/videos/`, `assets/sounds/`

`npm run assets:manifest` runs automatically on `npm run dev` and `npm run build` (`predev` / `prebuild`).

---

## 2. Where to Enter MongoDB URI & Initialise Admin Account

1. Run the setup command:

```bash
npm run setup
```

2. Open `.env.local` and paste your MongoDB Atlas connection string into:

```env
MONGODB_URI=mongodb+srv://...
```

3. Re-run setup to test MongoDB connectivity, initialize all 14 collections, and seed the Admin credentials (`ADMIN_INITIAL_PASSWORD`) and girlfriend access code (`GUEST_INITIAL_CODE`) from `.env.local`:

```bash
npm run setup
```

Existing credentials and customised database content are never overwritten on subsequent runs.

---

## 3. Vercel Environment Variables & Deployment

Set these **4 Environment Variables** in Vercel Project Settings -> Environment Variables (copy the values from `.env.local`):

- `MONGODB_URI`
- `SESSION_SECRET`
- `ADMIN_INITIAL_PASSWORD`
- `GUEST_INITIAL_CODE`

Deploy using Vercel CLI (`vercel --prod`) or your connected Git repository. `next.config.ts` automatically traces `./assets/**/*` into `/api/media/*`, disables search-engine indexing (`X-Robots-Tag: noindex, nofollow`), and disables public API caching (`Cache-Control: private, no-store`).

---

## 4. How to Access the Admin Dashboard & Change Her Access Code

1. Open `/admin/login` (for example `https://your-domain.vercel.app/admin/login`).
2. Sign in using `ADMIN_INITIAL_PASSWORD`.
3. Open **Website Settings** inside `/admin` to customise messages, pick photographs, edit the Final Romantic Letter, or toggle **Admin Preview: Unlock Midnight Surprise Now** to preview the 1 Jan 2027 Midnight Surprise without altering the real IST date (`2027-01-01T00:00:00+05:30`).
4. Open **Security** inside `/admin` -> **Girlfriend Personal Access Code** to change her secret entry code anytime, or update your Admin Password.
