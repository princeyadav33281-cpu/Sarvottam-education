# Supabase Configuration Guide

## Database
1. supabase.com पर **New project** बनाएँ (पहले test project)।
2. **SQL Editor** में `supabase/setup_all.sql` का पूरा text paste करके **Run** करें। नए, खाली project पर **एक ही बार** चलाएँ।
3. `supabase/migrations/` वही SQL हिस्सों में है। `setup_all.sql` चलाने के बाद इन्हें **न चलाएँ**।
4. Error आए तो पूरा message copy करें।

इसी से `library` नाम का private Storage bucket (सिर्फ़ PDF, 50 MB) और उसकी policies बनती हैं।

## Keys
**Project Settings** से Project URL और **anon / publishable key** लें। `service_role` key कहीं न डालें।

## Authentication
- Sign-ups और email confirmation चालू रखें।
- **URL Configuration**: Site URL = `https://USERNAME.github.io/REPO/`
- Redirect URLs: ऊपर वाला URL और `https://USERNAME.github.io/REPO/?reset=1`
- असली उपयोग से पहले Custom SMTP लगाएँ।

## पहला Super Admin
App में account बनाकर email confirm करें, फिर:

`update public.profiles set role='super_admin', approved=true where email='you@example.com';`

## RLS जाँच (ज़रूरी)
अलग-अलग test accounts से देखें:
- बिना approval का account कोई data न देखे।
- Student दूसरे student का data, `questions` या `audit_logs` न पढ़ सके।
- Parent सिर्फ़ linked बच्चे का data देखे।
- Teacher बिना assigned subject में बदलाव न कर सके।
- Admin की बंद की गई permission पर बदलाव रुक जाए।
- Course में enroll न हुआ student lessons और files न देख सके।
