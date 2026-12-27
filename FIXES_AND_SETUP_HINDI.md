# SARVOTTAM project — corrections

इस पैकेज में `src/` को Vite का मुख्य source folder रखा गया है।

## किए गए सुधार
- `src` के भीतर local import paths को उसी folder structure के अनुसार ठीक किया गया।
- `AuthContext.jsx`, `supabase.js`, `ui.jsx`, `Layout.jsx` और page modules के import paths मिलाए गए।
- `context/Authcontext.jsx` नाम वाली duplicate/case-mismatched पुरानी फाइल हटाई गई; मुख्य auth provider `src/AuthContext.jsx` है।
- `index.html` में public icon/manifest paths ठीक किए गए।
- PWA manifest, public icons और service worker जोड़े/सही जगह रखे गए।

## GitHub Actions / Supabase
- Repository root में `package.json` और `index.html` रखें।
- GitHub Actions में `SARVOTTAM Android Build` workflow चलाएँ।
- Supabase सुविधा चालू करने के लिए repository Settings → Secrets and variables → Actions में ये secrets बनाएँ: `VITE_SUPABASE_URL` और `VITE_SUPABASE_ANON_KEY`। इनके बिना public UI build हो सकता है, लेकिन Supabase login/database features काम नहीं करेंगे।
- इस environment में npm registry से dependencies install नहीं हो सकीं, इसलिए यहाँ production build/Android APK को run करके verify नहीं किया जा सका। GitHub Actions का अगला run अंतिम verification होगा।
