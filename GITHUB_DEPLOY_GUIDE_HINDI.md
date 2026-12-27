# GitHub Upload और Deployment Guide

1. GitHub पर नई repository बनाएँ (branch `main`)।
2. ZIP खोलें और **अंदर की** सारी files upload करें; `package.json` सबसे ऊपर दिखे।
3. `.github/workflows/deploy.yml` hidden folder में है। छूट जाए तो **Add file > Create new file** में यही पूरा path लिखकर text paste करें।
4. **Settings > Pages > Source: GitHub Actions**
5. **Settings > Secrets and variables > Actions > Variables** में `VITE_SUPABASE_URL` और `VITE_SUPABASE_ANON_KEY` जोड़ें।
6. **Actions** tab में workflow चलाएँ। यही पहला असली production build होगा।

## Error आए तो
- लाल निशान: failed step खोलकर पूरा error copy करें।
- "Sign-in is not set up yet": variables जोड़कर workflow दोबारा चलाएँ।

## Computer पर चलाना (Node 22)
`.env.example` को `.env` नाम से copy करके values भरें, फिर `npm install`, `npm run build`, `npm run preview`।

सफल `npm install` के बाद बनी `package-lock.json` को भी commit करें।

## Phone पर PWA test
Chrome में site खोलें > **Install app** > एक बार pages खोलें > internet बंद करके app दोबारा खोलें। Offline में app की screen खुलेगी, database का data नहीं आएगा।
