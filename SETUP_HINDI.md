# सेटअप गाइड (हिंदी)

पहले एक **नया** टेस्ट प्रोजेक्ट बनाएँ। पुरानी वेबसाइट को न छेड़ें, और जाँच पूरी होने तक असली छात्र डेटा न डालें।

## 1. Supabase
1. supabase.com पर अकाउंट बनाकर **New project** बनाएँ।
2. **SQL Editor** खोलें, `supabase/setup_all.sql` का पूरा टेक्स्ट पेस्ट करें और **Run** दबाएँ। सिर्फ़ यही एक फ़ाइल चलानी है। Error आए तो उसका पूरा संदेश कॉपी करके भेजें।
3. **Project Settings** से Project URL और **anon / publishable key** कॉपी करें। `service_role` या secret key कभी ऐप या GitHub में न डालें।

## 2. GitHub
1. नई repository बनाएँ।
2. ZIP खोलकर **अंदर की** सारी फ़ाइलें `main` branch में अपलोड करें (`package.json` सबसे ऊपर दिखना चाहिए)।
3. `.github/workflows/deploy.yml` छिपा हुआ फ़ोल्डर है। अगर अपलोड न हो तो **Add file > Create new file** दबाएँ, नाम में `.github/workflows/deploy.yml` लिखें और फ़ाइल का टेक्स्ट पेस्ट करें।
4. **Settings > Pages > Source: GitHub Actions** चुनें।
5. **Settings > Secrets and variables > Actions > Variables** में `VITE_SUPABASE_URL` और `VITE_SUPABASE_ANON_KEY` जोड़ें।
6. **Actions** टैब में workflow चलाएँ। हरा निशान मतलब सफल। लाल हो तो error भेजें।

## 3. लॉगिन सेटिंग (Supabase > Authentication)
1. Sign-ups चालू रखें, email confirmation चालू रखें, password कम से कम 8 अक्षर।
2. **URL Configuration** में Site URL अपनी ऐप का पता रखें (जैसे `https://USERNAME.github.io/REPO/`)। Redirect URLs में यही पता और आख़िर में `?reset=1` वाला पता, दोनों जोड़ें।
3. असली उपयोग से पहले Custom SMTP लगाएँ।

## 4. पहला Super Admin
1. ऐप में अपना अकाउंट बनाएँ और email confirm करें।
2. SQL Editor में चलाएँ (अपना email लिखें):
   `update public.profiles set role='super_admin', approved=true where email='you@example.com';`
3. दोबारा लॉगिन करें। बाकी Admin आप ऐप से बना सकते हैं।

## 5. जाँच
- टेस्ट student, teacher और parent अकाउंट बनाकर approve करें।
- एक class, batch, subject, homework, test और fee बनाकर देखें।
- student को दूसरे student का डेटा या Admin panel नहीं दिखना चाहिए।
- फ़ोन के Chrome में **Install app / Add to Home screen** से ऐप इंस्टॉल करें। फिर internet बंद करके खोलें।

## विस्तार से
- `SUPABASE_GUIDE_HINDI.md`
- `GITHUB_DEPLOY_GUIDE_HINDI.md`
- `FEATURE_STATUS.md` (क्या बना है, क्या बाकी है)
- `AUDIT_REPORT.md`
