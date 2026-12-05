# النشر بـ GitHub Actions

**الملف:** `.github/workflows/deploy.yml` · **القرار:** `D-132`

الـ workflow يدخل الخادم بـ SSH ويشغّل `deploy/update.sh` — أي ما كنت تكتبه يدويًّا في طرفية cPanel.
**لا يتصل بقاعدة البيانات مباشرة**؛ الترحيلات يشغّلها `update.sh` من الخادم نفسه.

## الإعداد — مرة واحدة

1. **فعّل SSH** في Hostinger: hPanel ← Advanced ← SSH Access. دوّن المضيف والمنفذ والمستخدم.
2. **أنشئ مفتاحًا مخصّصًا للنشر** على جهازك (لا تستعمل مفتاحك الشخصي):
   ```bash
   ssh-keygen -t ed25519 -f athar-deploy -C "github-actions-deploy" -N ""
   ```
3. **ضع المفتاح العام** (`athar-deploy.pub`) في `~/.ssh/authorized_keys` على الخادم.
4. **التقط بصمة الخادم:**
   ```bash
   ssh-keyscan -p <المنفذ> <المضيف>
   ```
5. **أضف خمسة أسرار** في GitHub: Settings ← Secrets and variables ← Actions ← New repository secret:

   | السر | القيمة |
   |---|---|
   | `DEPLOY_SSH_KEY` | محتوى `athar-deploy` (المفتاح **الخاص**) كاملًا |
   | `DEPLOY_KNOWN_HOSTS` | ناتج `ssh-keyscan` من الخطوة 4 |
   | `DEPLOY_HOST` | المضيف |
   | `DEPLOY_PORT` | المنفذ |
   | `DEPLOY_USER` | اسم المستخدم |

6. **احذف** ملفي `athar-deploy` و`athar-deploy.pub` من جهازك بعد الإضافة.

## التشغيل

**تلقائيًّا:** كل دمج في `main` ينشر. تعديل لا يمسّ إلا `docs/**` أو ملفات `.md` لا ينشر.

**يدويًّا:** GitHub ← Actions ← **deploy-production** ← Run workflow ← اختر `main` ← اكتب `deploy` ← Run.

- النشر من `main` فقط، واليدوي بكلمة تأكيد.
- **الترحيلات تعمل على قاعدة الإنتاج مع كل دمج.** ما لم يُختبر قبل الدمج يصل الإنتاج (انظر `D-130`: ترحيل معطوب أوقف النشر نصف الطريق). فعّل حماية الفرع `main` (Settings ← Branches) لتشترط مراجعة طلب الدمج.
- نشران متزامنان لا يعملان معًا.
- المفتاح الخاص يُحذف من المشغّل في نهاية كل تشغيل.

## ما لا يفعله

- لا يشغّل البوابات `G1…G12` قبل النشر — شغّلها قبل الدمج.
- لا يعود إلى النسخة السابقة عند الفشل. الترحيلات التي نُفّذت تبقى؛ راجع `deploy/README.md` للتراجع.
- لا يدوّر كلمة مرور الإنتاج (`D-37`).
