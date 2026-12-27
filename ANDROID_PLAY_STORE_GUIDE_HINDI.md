# SARVOTTAM EDUCATION – Android / Play Store तैयारी

इस प्रोजेक्ट का मूल ऐप React + Vite है। Android पैकेज बनाने के लिए Capacitor जोड़ा गया है। `android/` native project पहली बार स्थानीय कंप्यूटर पर generate होगा। इस ZIP में अभी signed APK/AAB नहीं है।

## 1. जरूरी सॉफ्टवेयर
- Node.js 20 या उससे नया LTS
- Android Studio का वर्तमान stable संस्करण
- Android SDK और Build Tools (Android Studio के SDK Manager से)
- Google Play Console developer account (प्रकाशित करने के लिए)

## 2. Supabase पहले configure करें
1. Supabase में नया test project बनाएं।
2. `supabase/setup_all.sql` को खाली project के SQL Editor में एक बार चलाएं।
3. Project URL और anon/publishable key लें। `service_role` या secret key कभी ऐप में न डालें।
4. `.env.example` की कॉपी `.env` बनाएं और `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` भरें।
5. Authentication URL Configuration में ऐप के web URL और password-reset redirect की अनुमति दें।
6. पहले test accounts से सभी roles और RLS policies जाँचें।

## 3. Android प्रोजेक्ट बनाएं
प्रोजेक्ट की root directory में terminal खोलें:

```bash
npm install
npx cap add android
npm run cap:sync
npm run android
```

Android Studio खुलेगा। Gradle sync पूरा होने दें। फोन पर जाँच के लिए Developer Options और USB debugging चालू करके फोन जोड़ें, फिर Android Studio में Run दबाएं।

## 4. Release AAB बनाएं
1. Android Studio में **Build > Generate Signed Bundle / APK** खोलें।
2. **Android App Bundle (AAB)** चुनें।
3. नया upload keystore बनाएं और उसे सुरक्षित backup में रखें। Keystore/password किसी को न भेजें और GitHub में commit न करें।
4. Release build बनाएं। Play Store के लिए AAB upload करें।
5. `versionCode` हर नई release में बढ़ाएं।

## 5. Play Store पर प्रकाशित करने से पहले
- ऐप के सभी flows असली Android फोन पर जाँचें: signup, email confirmation, login, password reset, role access, tests, fees, files और logout।
- RLS को Student, Teacher, Parent, Admin और Super Admin के अलग-अलग test accounts से verify करें।
- Privacy Policy URL, Data Safety form, app access instructions, screenshots, app icon, feature graphic और store listing तैयार करें।
- Play Console में उस समय लागू target API, testing-track और account verification requirements पूरी करें।
- अगर ऐप में account creation है तो Play Console की account deletion policy/requirements के अनुसार in-app और web deletion प्रक्रिया उपलब्ध कराएं।

## महत्वपूर्ण स्थिति
- Capacitor config और Android setup commands जोड़े गए हैं।
- इस वातावरण में npm registry/Android SDK से install और Gradle build नहीं चलाया गया है। इसलिए अभी APK/AAB बना हुआ या Play Store-ready प्रमाणित नहीं है।
- मूल audit के अनुसार database execution, real RLS behavior, real production build और GitHub deployment पहले भी test नहीं हुए थे। पहले इन्हें test करें; production student data न डालें।
