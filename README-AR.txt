GRoupDark — بداية مشروع الموقع

المحتويات:
- index.html و style.css: واجهة الموقع.
- app.js: تسجيل الدخول وعرض الأدوات.
- config.js: إعدادات الربط مع Supabase.
- database.sql: جدول الأدوات وسياسة عرضها.

مهم:
هذا قالب بداية، ولن يعمل تسجيل Google/Discord قبل إعداد Supabase ومزوّدي OAuth.

الخطوات:
1) أنشئ مشروعاً في Supabase.
2) من Project Settings > API انسخ Project URL و anon/public key.
3) ضع القيمتين في config.js. لا تضع service_role key أبداً.
4) من SQL Editor شغّل محتوى database.sql.
5) من Authentication > Providers فعّل Google و Discord وأدخل بيانات OAuth التي تحصل عليها من لوحتي المطورين الرسميتين.
6) أضف عنوان موقعك ضمن Site URL و Redirect URLs في إعدادات Supabase، وكذلك ضمن عناوين إعادة التوجيه المسموحة لدى مزوّدي OAuth.
7) ارفع ملفات المشروع على استضافة مواقع ثابتة مثل Netlify أو Cloudflare Pages، ثم حدّث عناوين إعادة التوجيه بعنوان موقعك المنشور.
8) لإضافة أداة: افتح Table Editor > tools وأضف name و description و image_url و download_url.

تنبيه أمني:
- لا تطلب من الزوار كلمات مرور Google أو Discord داخل موقعك.
- تسجيل الدخول يتم لدى Google أو Discord ثم يعود الزائر للموقع.
- لا تضع مفاتيح سرية في ملفات الواجهة.
- إدارة الأدوات حالياً من لوحة Supabase فقط؛ لا توجد لوحة إدارة مخصصة داخل الموقع في هذه النسخة.
- لا ترفع ملفات تنفيذية مجهولة أو برامج لا تملك حق توزيعها. افحص الملفات واجعل مصدر التحميل واضحاً.
