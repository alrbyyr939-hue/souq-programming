# سوق البرمجة

## 1) Supabase
1. أنشئ مشروعا على supabase.com
2. SQL Editor: الصق محتوى `supabase.sql` وشغله
3. Authentication > Providers > Email: عطّل "Confirm email" للبداية (أو خلّه مفعلا ليصل المستخدم رابط تأكيد)
4. Project Settings > API: انسخ Project URL و anon public key

## 2) التشغيل المحلي
```
cp .env.example .env     # عبّ القيم
npm install
npm run dev
```

## 3) النشر على Vercel
1. ارفع المجلد إلى GitHub (ملف .env لا يُرفع)
2. في Vercel: Add New Project > اختر المستودع (Framework: Vite)
3. Settings > Environment Variables: أضف نفس المتغيرات (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_WHATSAPP)
4. Deploy

## 4) الإعلانات (AdSense)
بعد موافقة Google على موقعك أضف VITE_ADSENSE_CLIENT (ca-pub-...) و VITE_ADSENSE_SLOT في Vercel وأعد النشر.
قبلها تظهر بطاقات "أعلن هنا" التي تفتح واتساب.

## 5) تحويله لتطبيق جوال
بعد النشر: ثبّت Capacitor داخل المشروع (`npm i @capacitor/core @capacitor/cli`، ثم `npx cap init` و `npx cap add android`) وابنِ ملف APK/AAB من Android Studio.
