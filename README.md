# منصة أكاديمية مصطفى شهدي لتعليم القرآن الكريم والعلوم الشرعية

منصة تعليمية متكاملة (LMS) لأكاديمية قرآن أونلاين. فيها 3 أنواع مستخدمين: طالب ومعلم ومشرف، ولكل واحد لوحة. والأجزاء دي كلها مربوطة ببعض: اشتراكات، وجدولة حصص، وحصص مباشرة على Google Meet، وتقارير بعد كل حصة، ومكتبة كتب ومناهج، وحسابات للمعلمين.

> المستند ده هو المرجع التقني للمشروع. أي مساعد كود (AI) أو مطوّر يشتغل على الريبو يقراه الأول ويمشي عليه.

---

## الفهرس

1. [الفكرة في سطرين](#الفكرة-في-سطرين)
2. [المستخدمون والصلاحيات](#المستخدمون-والصلاحيات)
3. [الخصائص بالتفصيل](#الخصائص-بالتفصيل)
4. [التقنيات المختارة ولماذا](#التقنيات-المختارة-ولماذا)
5. [المعمارية](#المعمارية)
6. [نموذج البيانات](#نموذج-البيانات)
7. [Design Patterns](#design-patterns)
8. [الخوارزميات](#الخوارزميات)
9. [تكامل Google Meet](#تكامل-google-meet)
10. [الإشعارات](#الإشعارات)
11. [الدفع](#الدفع)
12. [الأمان](#الأمان)
13. [هيكل المجلدات](#هيكل-المجلدات)
14. [متغيرات البيئة](#متغيرات-البيئة)
15. [التشغيل محليًا](#التشغيل-محليًا)
16. [الاختبارات والجودة](#الاختبارات-والجودة)
17. [مراحل التنفيذ](#مراحل-التنفيذ)
18. [قواعد العمل على الريبو](#قواعد-العمل-على-الريبو)

---

## الفكرة في سطرين

1. الطالب **يشترك في باقة**، والمشرف **يربطه بمعلم** في مواعيد أسبوعية ثابتة.
2. المنصة **تولّد الحصص تلقائيًا**، ولكل حصة لينك Meet خاص بيها، ومعاها تذكيرات وزرار دخول. وبعد الحصة المعلم **يكتب تقرير**، فيتحدّث تقدم الطالب وتتحسب مستحقات المعلم لوحدها.

```
اشتراك ← تعيين (طالب + معلم + مواعيد) ← حصص ← (لينك Meet + تذكيرات) ← حضور + تقرير ← تقدم الطالب + مستحقات المعلم
```

---

## المستخدمون والصلاحيات

| الدور | الكود | يقدر يعمل إيه |
| --- | --- | --- |
| طالب | `student` | يشوف حصصه، ويدخل الحصة، ويقرا تقاريره، ويفتح المكتبة حسب باقته، ويدير اشتراكه |
| معلم | `teacher` | يشوف طلابه وحصصه، ويحدد أوقات فراغه، ويسجل الحضور والتقرير، ويشوف مستحقاته |
| مشرف | `supervisor` | بيدير الأكاديمية بالكامل: المستخدمين، والباقات، والجدولة، والمدفوعات، والمكتبة، والتقارير |

- أي حد بيسجل من الموقع بيبقى **طالب** تلقائيًا. المشرف هو اللي يحوّل أي حساب لمعلم أو مشرف.
- **أول مشرف** بيتعمل يدويًا مرة واحدة من SQL Editor في Supabase:
  ```sql
  update public.profiles set role = 'supervisor' where id = (select id from auth.users where email = 'owner@example.com');
  ```

الصلاحيات بتتطبق على **مستويين**:
- في الواجهة: إخفاء الصفحات والأزرار.
- في قاعدة البيانات: Row Level Security. **ده الحماية الحقيقية**، والواجهة مجرد راحة للمستخدم.

---

## الخصائص بالتفصيل

### الموقع العام
الرئيسية، والباقات، وصفحة الباقة والدفع، والمعلمون، والمكتبة، وصفحة الكتاب، والأسئلة الشائعة، وتواصل معنا، والخصوصية والشروط. اللغات: عربي (افتراضي، RTL) وإنجليزي.

### لوحة الطالب
- **الرئيسية:** الحصة القادمة، وعداد تنازلي، وزرار "ادخل الحصة" بيظهر قبل الموعد بـ 10 دقايق، وآخر تقرير، ونسبة الحضور.
- **جدولي:** تقويم أسبوعي وشهري، وطلب تأجيل حسب سياسة الأكاديمية.
- **تقارير الحصص:** التسميع، والمراجعة، والتقييم، والملاحظات، والواجب.
- **تقدمي:** خطة الحفظ أو المنهج، والموضع الحالي، ورسم بياني للتقدم.
- **مكتبتي:** الكتب المتاحة لمستواه وباقته.
- **اشتراكي:** الباقة، وتاريخ التجديد، والحصص المتبقية، والمدفوعات، والتجديد أو الترقية.
- **الإشعارات** و**حسابي** (ومنه المنطقة الزمنية ورقم الواتساب).

### لوحة المعلم
- **حصص اليوم:** زرار "ابدأ الحصة"، وبيانات الطالب وآخر تقرير ليه.
- **جدولي وأوقات فراغي:** المعلم يحدد الساعات المتاحة كل أسبوع، والجدولة بتعتمد عليها.
- **طلابي:** ملف لكل طالب فيه خطته وتقاريره.
- **تسجيل الحصة:** فورم سريع (حضر أو غاب أو اتأخر، والتسميع، والمراجعة، والتقييم، والملاحظات، والواجب).
- **حساباتي:** الساعات، والمستحق، والمصروف، والمتبقي.
- **المكتبة** و**حسابي** (والنبذة والإجازات بتظهر في صفحة المعلمين).

### لوحة المشرف
- **نظرة عامة:** الطلاب النشطين، وحصص اليوم، ونسبة الحضور، والإيرادات، والاشتراكات اللي قربت تنتهي.
- **الطلاب** و**المعلمون** (ومنها سعر الساعة لكل معلم).
- **الجدولة:** ربط الطالب بمعلم، وتوليد المواعيد، والتأجيل، والتعويض، وتغيير المعلم.
- **الباقات** و**الاشتراكات والمدفوعات** (ومنها تسجيل دفعة يدويًا).
- **حسابات المعلمين:** كشف شهري، وتسجيل صرف.
- **المكتبة والمناهج:** الرفوف، والمستويات، والصلاحية (للكل أو للمشتركين بس)، وخطط الحفظ.
- **التقارير:** الحضور، والتجديد، والإيرادات، وأداء المعلمين، مع تصدير CSV.
- **الإعدادات:** بيانات الأكاديمية، وسياسة التأجيل، ونصوص الإشعارات، والصلاحيات.

---

## التقنيات المختارة ولماذا

| الطبقة | الاختيار | السبب |
| --- | --- | --- |
| الإطار | **Next.js (App Router) + TypeScript** | الموقع العام واللوحات وواجهات الـ API في مشروع واحد. ومعاه SSR عشان السيو، وServer Actions للعمليات. |
| الواجهة | **Tailwind CSS + shadcn/ui** | مكونات جاهزة سهل تعديلها، وبتدعم RTL بالـ logical properties (`ms-*` و`me-*`). |
| اللغات | **next-intl** | عربي وإنجليزي، وكل لغة ليها مسار (`/ar` و`/en`). |
| قاعدة البيانات | **PostgreSQL على Supabase** | البيانات علائقية (اشتراكات وحصص ومدفوعات)، وPostgres بيدينا قيود قوية زي منع تعارض المواعيد. |
| الدخول | **Supabase Auth** | إيميل وكلمة مرور، أو OTP، أو دخول بجوجل. ومربوط مباشرة بـ RLS. |
| الملفات | **Supabase Storage** | ملفات الكتب (PDF) بروابط موقّعة (signed URLs) ليها مدة صلاحية. |
| المهام المجدولة | **pg_cron + Supabase Edge Functions** (أو Vercel Cron) | توليد الحصص، والتذكيرات، وإنشاء لينكات Meet، وإنهاء الاشتراكات. |
| التحقق من البيانات | **Zod** | Schema واحد بيتحقق من الفورم في الواجهة والسيرفر. |
| الفورمز | **react-hook-form** | أداء كويس، ومتكامل مع Zod. |
| جلب البيانات في الواجهة | **TanStack Query** (عند الحاجة) | كاش وتحديث للصفحات التفاعلية زي التقويم. |
| التقويم | **FullCalendar** أو مكون مخصص | عرض أسبوعي وشهري. |
| التواريخ | **date-fns + date-fns-tz** | المناطق الزمنية: الطالب ممكن يكون في الخليج والمعلم في مصر. |
| الحصص | **Google Calendar API + Meet REST API** | لينك Meet تلقائي لكل حصة، وبيانات حضور. |
| الإيميل | **Resend** (أو SMTP) | إشعارات الإيميل. |
| واتساب | **WhatsApp Cloud API (Meta)** | تذكيرات وتقارير برسائل Template معتمدة. |
| الدفع | **Paymob** (كروت ومحافظ) + **Fawry** (اختياري) | الأنسب للسوق المصري. |
| الاستضافة | **Vercel** للتطبيق، و**Supabase** للبيانات | الباقات المجانية بتكفي في البداية. |
| المراقبة | **Sentry** | تتبع الأخطاء. |
| الاختبارات | **Vitest** و**Playwright** | Unit للخوارزميات، وE2E للمسارات المهمة. |

**ليه مش WordPress؟** لأن قلب المنصة (الجدولة، وتوليد الحصص، والتقارير، والمستحقات) منطق مخصص. لو اتبنى على إضافات، هيبقى هش وصعب يتطور. ممكن الموقع التسويقي الحالي يفضل زي ما هو، والمنصة تشتغل على subdomain زي `app.`.

**ليه Supabase؟** بيوفر Postgres وAuth وStorage وCron وRLS في مكان واحد، ومن غير سيرفر نديره بنفسنا. وده مناسب لمطوّر واحد ولميزانية محدودة.

---

## المعمارية

**Modular Monolith:** تطبيق واحد مقسم لوحدات (modules) واضحة الحدود. مفيش microservices، لأن حجم المشروع والفريق مش محتاجينها.

```
┌──────────────────────────── Next.js App ────────────────────────────┐
│  (public)  الموقع العام        (student) (teacher) (supervisor)      │
│                     ↓ Server Components / Server Actions ↓           │
│  ┌──────────── modules (منطق الأعمال) ─────────────┐                 │
│  │ identity · billing · scheduling · sessions ·    │                 │
│  │ reports · progress · library · payouts · notify │                 │
│  └──────────────────────┬──────────────────────────┘                 │
│                ports (واجهات) ← adapters (Google, Paymob, WhatsApp)   │
└──────────────────────────┼───────────────────────────────────────────┘
                           ↓
        Supabase: Postgres (+RLS, +pg_cron) · Auth · Storage · Edge Functions
                           ↑
              Webhooks: Paymob · Google (اختياري) · WhatsApp status
```

**قواعد المعمارية:**
- الصفحات **ماتكلمش قاعدة البيانات مباشرة** في العمليات اللي بتغيّر بيانات. بتنادي use-case من الـ module.
- كل module ليه `domain` (أنواع وقواعد نقية من غير I/O)، و`application` (الـ use cases)، و`infrastructure` (قاعدة البيانات والخدمات الخارجية).
- الخدمات الخارجية بتتنادى من ورا **interface**، عشان نقدر نبدّل Meet بـ Zoom أو Paymob بـ Fawry من غير ما نغيّر المنطق.
- الأحداث المهمة (حصة اتعملت، تقرير اتكتب، دفع نجح) بتتسجل في جدول `domain_events`، وبيتفرّع منها الإشعارات والتحديثات.

---

## نموذج البيانات

> الأسماء بالإنجليزي في الكود. كل جدول فيه `id uuid`، و`created_at`، و`updated_at`. وكل التواريخ `timestamptz` بتتخزن UTC.

### الهوية
| الجدول | أهم الأعمدة |
| --- | --- |
| `profiles` | `user_id` (من auth)، `role`، `full_name`، `phone_whatsapp`، `timezone`، `locale`، `avatar_url` |
| `teacher_profiles` | `user_id`، `bio`، `ijazat`، `specialties[]`، `hourly_rate`، `currency`، `is_public` |

### الباقات والاشتراكات
| الجدول | أهم الأعمدة |
| --- | --- |
| `plans` | `name`، `sessions_per_week`، `session_minutes`، `price`، `currency`، `is_active` |
| `subscriptions` | `student_id`، `plan_id`، `status` (`pending`/`active`/`past_due`/`expired`/`cancelled`)، `period_start`، `period_end`، `sessions_quota`، `sessions_used`، `reschedules_used` |
| `payments` | `subscription_id`، `amount`، `currency`، `provider` (`paymob`/`fawry`/`manual`)، `provider_ref`، `status`، `paid_at` |

### الجدولة والحصص
| الجدول | أهم الأعمدة |
| --- | --- |
| `teacher_availability` | `teacher_id`، `weekday`، `start_time`، `end_time`، `timezone` |
| `availability_exceptions` | `teacher_id`، `starts_at`، `ends_at`، `reason` (إجازة مثلًا) |
| `enrollments` | `student_id`، `teacher_id`، `subscription_id`، `status`، `started_on` (التعيين: الطالب مع المعلم) |
| `recurring_slots` | `enrollment_id`، `weekday`، `start_time`، `duration_minutes`، `timezone` |
| `sessions` | `enrollment_id`، `teacher_id`، `student_id`، `starts_at`، `ends_at`، `status` (`scheduled`/`live`/`completed`/`missed_student`/`missed_teacher`/`cancelled`/`rescheduled`)، `meet_url`، `calendar_event_id`، `rescheduled_from_id`، **`period tstzrange`** |
| `attendance` | `session_id`، `user_id`، `joined_at`، `left_at`، `source` (`manual`/`meet_api`) |

### التقارير والتقدم
| الجدول | أهم الأعمدة |
| --- | --- |
| `session_reports` | `session_id`، `attendance_status`، `memorized_from`، `memorized_to`، `revised_from`، `revised_to`، `tajweed_rating`، `memorization_rating`، `notes`، `homework` |
| `curricula` | `title`، `type` (`hifz`/`tajweed`/`qiraat`/`mutun`)، `level` |
| `curriculum_units` | `curriculum_id`، `order`، `title`، `ref_from`، `ref_to` (مثلًا سورة:آية) |
| `student_plans` | `student_id`، `curriculum_id`، `current_unit_id`، `started_on`، `target_date` |
| `progress_entries` | `student_id`، `unit_id`، `status`، `score`، `session_id` |

### المكتبة
| الجدول | أهم الأعمدة |
| --- | --- |
| `shelves` | `name`، `order` |
| `books` | `shelf_id`، `title`، `author`، `level`، `access` (`public`/`subscribers`/`plan`)، `file_path`، `cover_path` |
| `book_plan_access` | `book_id`، `plan_id` |

### المستحقات
| الجدول | أهم الأعمدة |
| --- | --- |
| `payout_periods` | `month`، `status` (`open`/`locked`/`paid`) |
| `teacher_ledger` | `teacher_id`، `period_id`، `session_id`، `kind` (`earning`/`adjustment`/`payout`)، `minutes`، `amount` |

### البنية التحتية
| الجدول | أهم الأعمدة |
| --- | --- |
| `domain_events` | `type`، `payload jsonb`، `occurred_at`، `processed_at` |
| `notifications` | `user_id`، `channel` (`in_app`/`email`/`whatsapp`)، `template`، `payload`، `status`، `attempts`، `next_attempt_at`، `idempotency_key` |
| `audit_log` | `actor_id`، `action`، `entity`، `entity_id`، `diff jsonb` |
| `settings` | `key`، `value jsonb` (سياسة التأجيل، وأوقات التذكير، وغيرها) |

### العلاقات الأساسية
```
profiles ─┬─< subscriptions >── plans
          │        └─< payments
          ├─< enrollments >── teacher_profiles
          │        └─< recurring_slots
          │        └─< sessions ─┬─ session_reports
          │                      ├─< attendance
          │                      └─ teacher_ledger
          ├─< student_plans >── curricula ─< curriculum_units
books >── shelves ; books >─< plans (book_plan_access)
```

---

## Design Patterns

| النمط | فين بنستخدمه | ليه |
| --- | --- | --- |
| **Modular Monolith** | المشروع كله | فصل واضح من غير تعقيد التوزيع |
| **Ports & Adapters (Hexagonal)** | `MeetingProvider`، `PaymentProvider`، `MessageChannel` | نبدّل Meet بـ Zoom، أو Paymob بـ Fawry، من غير ما نلمس المنطق |
| **Repository** | الوصول للبيانات جوه كل module | يعزل الاستعلامات ويسهّل الاختبار |
| **Use Case / Command** | `EnrollStudent`، `GenerateSessions`، `SubmitReport`، `RescheduleSession` | كل عملية أعمال ليها كلاس أو دالة واحدة واضحة |
| **State Machine** | حالة الاشتراك والحصة والدفع | يمنع انتقالات غلط، زي حصة اتلغت ترجع `completed` |
| **Strategy** | سياسة التأجيل، وحساب أجر المعلم (بالساعة أو بالحصة)، واختيار قناة الإشعار | قواعد بتتغير من الإعدادات من غير تعديل كود |
| **Observer / Domain Events** | `SessionCompleted`، `ReportSubmitted`، `PaymentSucceeded` | الإشعارات والمستحقات والتقدم بتتفاعل مع الحدث من غير ما تبقى مربوطة ببعض |
| **Transactional Outbox** | جدول `domain_events` و`notifications` | الحدث والبيانات بيتسجلوا في نفس الـ transaction، فمفيش إشعار بيضيع ومفيش إشعار لحاجة ماحصلتش |
| **Template Method / Templates** | نصوص الإشعارات | نص واحد لكل نوع، بمتغيرات، وبلغتين |
| **Factory** | إنشاء الـ provider المناسب من الإعدادات | `getMeetingProvider()` |
| **Idempotency Key** | Webhooks الدفع، وإرسال الإشعارات، وإنشاء لينكات Meet | لو الطلب اتكرر مايتنفذش مرتين |
| **Policy (RBAC + RLS)** | الصلاحيات | قواعد الوصول جوه قاعدة البيانات نفسها |

---

## الخوارزميات

### 1. توليد الحصص من المواعيد المتكررة (Recurrence Expansion)
- **المدخلات:** `recurring_slots` الخاصة بالتعيين، وفترة الاشتراك، واستثناءات المعلم، والعطلات.
- **الخطوات:** نلف على كل يوم في الفترة. لو اليوم يطابق `weekday` بتاع slot، نحوّل الوقت المحلي (بالـ timezone بتاع الـ slot) لـ UTC، ونتأكد إن الوقت مش جوه استثناء، وبعدين ننشئ `session`.
- **Idempotent:** فيه قيد فريد على `(enrollment_id, starts_at)`، فلو التوليد اشتغل مرتين مش هيكرر الحصص.
- **التوقيت الصيفي (DST):** بنحسب من الوقت المحلي لكل تاريخ لوحده، مش بإضافة 7×24 ساعة.
- **الحصة:** `sessions_quota = sessions_per_week × عدد الأسابيع`، ولو الأيام زادت عن الحصة نوقف التوليد.

### 2. منع تعارض المواعيد (Interval Overlap)
- شرط تداخل فترتين: `a.start < b.end AND b.start < a.end`.
- بنطبقه في قاعدة البيانات نفسها، عشان مستحيل يتكسر من أي مكان:
```sql
create extension if not exists btree_gist;
alter table sessions add constraint no_teacher_overlap
  exclude using gist (teacher_id with =, period with &&)
  where (status in ('scheduled','live'));
-- ونفس القيد على student_id
```

### 3. إيجاد الأوقات المتاحة للتعيين (Availability Matching)
- **المطلوب:** نلاقي أوقات مشتركة بين فراغ المعلم والوقت اللي الطالب عايزه، ومش متعارضة مع حصص المعلم الحالية.
- **الخوارزمية:** نحوّل الكل لفترات UTC، وبعدين **تقاطع فترات** (interval intersection)، وبعدها **طرح** (subtraction) الحصص المحجوزة، ونقسم الناتج لـ slots بطول الحصة. التعقيد O(n log n) بالترتيب ثم المرور مرة واحدة.

### 4. اقتراح معلم للطالب (Teacher Matching / Scoring)
نقطة لكل معلم = وزن × (تطابق التخصص) + وزن × (عدد الأوقات المتاحة المشتركة) + وزن × (حمل أقل، يعني ساعات أقل الشهر ده) + وزن × (متوسط التقييم) ± (تفضيل نوع المعلم لو مطلوب). المشرف بيشوف أعلى 3 وتختار منهم، والقرار النهائي بشري.

### 5. التأجيل والتعويض (Reschedule Policy)
- **Strategy من الإعدادات:** الحد الأقصى للتأجيل في الشهر، وأقل مهلة قبل الحصة (مثلًا 6 ساعات)، والغياب من غير إذن بيتحسب حصة.
- التعويض بيستخدم خوارزمية (3) عشان يلاقي أقرب slot جوه فترة الاشتراك.

### 6. آلة حالات الاشتراك (Subscription State Machine)
```
pending ──payment_succeeded──> active ──period_end + unpaid──> past_due ──grace_end──> expired
   │                             │ └──renewal_paid──> active (فترة جديدة تبدأ من period_end)
   └──cancel──> cancelled        └──cancel──> cancelled (في نهاية الفترة)
```
- لو الاشتراك منتهي والطالب دفع، الفترة الجديدة تبدأ من **تأكيد الدفع**. ولو لسه ساري، تبدأ من **تاريخ نهايته**. ده نفس اللي في الأسئلة الشائعة على الموقع الحالي.

### 7. التذكيرات (Scheduled Reminders)
- Cron كل دقيقة يدوّر على الحصص اللي `starts_at` بتاعها جوه نافذة التذكير (24 ساعة أو 15 دقيقة)، ومااتبعتلهاش تذكير قبل كده (مفتاح idempotency هو `session_id + type`).
- بيحط الإشعارات في `notifications` (Outbox)، وعامل تاني بيبعتها.

### 8. إعادة المحاولة (Retry with Exponential Backoff + Jitter)
- لكل إشعار أو API خارجي فشل: `next_attempt_at = now + base × 2^attempts + random_jitter`، وبحد أقصى 5 محاولات، وبعدها `failed` ويظهر تنبيه للإدارة.

### 9. حساب مستحقات المعلم (Payout Calculation)
- عند `SessionCompleted`، نضيف سطر `earning` في `teacher_ledger`: `amount = round(minutes / 60 × hourly_rate, 2)`.
- الحصة اللي فيها `missed_student` بتتحسب للمعلم حسب السياسة (Strategy). و`missed_teacher` مابتتحسبش.
- آخر الشهر الفترة بتتقفل (`locked`)، فمفيش تعديل من غير سطر `adjustment`. **دفتر قيود (ledger) append-only**، والرصيد هو مجموع السطور.
- المبالغ بتتخزن `numeric(12,2)`، **مش float**.

### 10. تتبع التقدم (Progress Tracking)
- المنهج مقسم لوحدات مرتبة (`curriculum_units`). التقرير بيحدد من وإلى، فنعلّم الوحدات المغطاة.
- **نسبة الإنجاز** = الوحدات المكتملة ÷ إجمالي الوحدات. **السرعة** = متوسط الوحدات في الأسبوع آخر 4 أسابيع. **التاريخ المتوقع للختم** = المتبقي ÷ السرعة.
- **المراجعة المتباعدة (Spaced Revision):** اقتراح للمعلم بالأجزاء اللي محتاجة مراجعة. كل جزء محفوظ ليه "موعد مراجعة قادم" بيبعد بفواصل متزايدة (1، 3، 7، 14، 30 يوم)، ولو التقييم ضعيف الفاصل يرجع لأوله. ودي نسخة مبسطة من فكرة SM-2.

### 11. الوصول للمكتبة (Access Control)
- `public`: الكل. `subscribers`: أي اشتراك `active`. `plan`: باقة معينة من `book_plan_access`.
- الملف بيتحمّل برابط موقّع (signed URL) صلاحيته قصيرة، بعد ما نتأكد من الصلاحية في السيرفر.

### 12. البحث في المكتبة
- Postgres Full-Text Search، مع تطبيع النص العربي: نشيل التشكيل، ونوحّد الألف (أ إ آ ← ا)، والتاء المربوطة (ة ← ه)، والياء (ى ← ي). ونستخدم `pg_trgm` عشان الأخطاء الإملائية.

---

## تكامل Google Meet

1. حساب Google للأكاديمية (Workspace أو جيميل عادي) بيعمل OAuth مرة واحدة من لوحة المشرف. الـ refresh token بيتخزن مشفّر.
2. لكل حصة جديدة، بنعمل حدث في التقويم عن طريق `events.insert` مع `conferenceDataVersion=1` و`conferenceData.createRequest` (`conferenceSolutionKey.type = "hangoutsMeet"`)، والطالب والمعلم ضيوف (attendees).
3. بنخزن `hangoutLink` في `sessions.meet_url`، و`event.id` في `calendar_event_id`.
4. لو الحصة اتأجلت، بنعدّل نفس الحدث (`events.patch`). ولو اتلغت، بنمسحه.
5. **زرار الدخول** بيظهر من `starts_at - 10min` لحد `ends_at`، وبيسجل نقرة في `attendance` (source = `manual`) قبل ما يحوّل على اللينك.
6. **اختياري (Workspace):** نستخدم Meet REST API (`conferenceRecords` و`participants`) عشان نسحب أوقات الدخول والخروج الفعلية. والتسجيلات والتفريغ النصي محتاجين باقات Workspace معينة.
7. كل ده جوه adapter بينفّذ `MeetingProvider`. وZoom بعدين يبقى adapter تاني.

> لو إنشاء اللينك فشل، الحصة تتعمل عادي بـ `meet_url = null`، والـ Cron يحاول تاني (Backoff). ولو قربنا من الموعد ولسه مفيش لينك، المشرف يوصله تنبيه.

---

## الإشعارات

| الحدث | القناة | المستلم |
| --- | --- | --- |
| ترحيب وبيانات الحساب | إيميل + واتساب | طالب |
| تعيين المعلم والمواعيد | داخل المنصة + إيميل + واتساب | طالب، معلم |
| تذكير قبل الحصة بـ 24 ساعة و15 دقيقة | واتساب + داخل المنصة | طالب، معلم |
| تأجيل أو إلغاء | الكل | طالب، معلم، إدارة |
| تقرير الحصة | واتساب + داخل المنصة | طالب |
| غياب | واتساب | طالب، مشرف |
| المعلم ماكتبش التقرير بعد ساعة | داخل المنصة | معلم |
| الاشتراك هينتهي بعد 3 أيام | واتساب + إيميل | طالب |
| نجاح الدفع | إيميل | طالب، إدارة |

- رسائل الواتساب اللي بتبدأ من المنصة لازم تكون **Templates معتمدة** من Meta.
- المستخدم يقدر يقفل قنوات معينة من إعداداته.

---

## الدفع

- **Paymob:** الطالب يختار الباقة، فنعمل `payment` بحالة `pending`، ويتحوّل على صفحة الدفع. بعدها بيوصل **Webhook**، فنتحقق من **HMAC**، وبعدين نعمل `PaymentSucceeded` ونفعّل الاشتراك.
- **لازم نعتمد على الـ webhook بس**، مش على صفحة الرجوع. والـ webhook لازم يكون idempotent بـ `provider_ref`.
- **الدفع اليدوي** (تحويل أو كاش): المشرف يسجله، وبيعدي على نفس الحدث.

---

## الأمان

- **RLS مفعّل على كل الجداول.** مثال: الطالب يشوف `sessions` اللي `student_id = auth.uid()` بس.
- `service_role key` **على السيرفر بس**، وماينفعش يظهر في المتصفح أبدًا.
- كل Server Action بيتحقق بـ Zod، وبيتأكد من الدور قبل التنفيذ.
- التحقق من توقيع webhooks الدفع والواتساب.
- الـ tokens بتاعة جوجل بتتخزن مشفرة (pgsodium أو Vault).
- Rate limiting على الدخول والفورمز العامة.
- `audit_log` لكل عملية مالية أو تغيير صلاحيات.
- أقل قدر ممكن من البيانات الشخصية، خصوصًا للطلاب الصغيرين.

---

## هيكل المجلدات

```
.
├── app/
│   ├── [locale]/
│   │   ├── (public)/            # الرئيسية، الباقات، المكتبة، المعلمون...
│   │   ├── (auth)/              # الدخول والتسجيل
│   │   ├── student/
│   │   ├── teacher/
│   │   └── supervisor/
│   └── api/
│       ├── webhooks/paymob/
│       ├── webhooks/whatsapp/
│       └── oauth/google/
├── modules/
│   ├── identity/        { domain/ application/ infrastructure/ }
│   ├── billing/
│   ├── scheduling/
│   ├── sessions/
│   ├── reports/
│   ├── progress/
│   ├── library/
│   ├── payouts/
│   └── notifications/
├── adapters/
│   ├── meeting/google-meet.ts   # implements MeetingProvider
│   ├── payment/paymob.ts        # implements PaymentProvider
│   └── messaging/whatsapp.ts    # implements MessageChannel
├── components/          # مكونات الواجهة (shadcn/ui)
├── lib/                 # supabase client, i18n, utils
├── messages/            # ar.json, en.json
├── supabase/
│   ├── migrations/      # كل تغيير في قاعدة البيانات migration
│   ├── seed.sql
│   └── functions/       # Edge Functions (cron jobs)
└── tests/
    ├── unit/
    └── e2e/
```

---

## متغيرات البيئة

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # سيرفر فقط
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=
PAYMOB_SECRET_KEY=
PAYMOB_PUBLIC_KEY=
PAYMOB_INTEGRATION_ID=
PAYMOB_HMAC_SECRET=
WHATSAPP_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_VERIFY_TOKEN=
RESEND_API_KEY=
APP_URL=
DEFAULT_TIMEZONE=Africa/Cairo
```

ملف `.env.example` بيترفع على الريبو، لكن `.env.local` **ماينفعش يترفع أبدًا**.

---

## التشغيل محليًا

```bash
pnpm install
pnpm exec supabase start       # Postgres + Auth + Storage محليًا (يحتاج Docker)
pnpm exec supabase db reset    # يطبّق migrations + seed
cp .env.example .env.local     # واملأ القيم
pnpm dev
```

أو على مشروع Supabase أونلاين: شغّل ملفات `supabase/migrations/*.sql` وبعدها `supabase/seed.sql` من SQL Editor، وحط المفاتيح في `.env.local`.

أوامر مفيدة: `pnpm test` (اختبارات الوحدة)، و`pnpm typecheck`، و`pnpm lint`، و`pnpm build`.

> ملاحظة: المشروع على **Next.js 16**. الـ middleware اسمه `proxy.ts`، و**Cache Components** شغالة، فأي قراءة للجلسة أو لقاعدة البيانات لازم تبقى جوه `<Suspense>`. اقرا `AGENTS.md` قبل ما تعدّل.

---

## الاختبارات والجودة

- **Unit (Vitest):** كل خوارزميات `scheduling` و`payouts` و`progress` و`subscription state machine`، وخصوصًا حالات المناطق الزمنية والتوقيت الصيفي ونهاية الشهر.
- **E2E (Playwright):** اشتراك ودفع (بوضع الاختبار)، وتعيين وتوليد حصص، ودخول الحصة، وكتابة تقرير، وظهوره للطالب.
- **RLS tests:** نتأكد إن الطالب مايقدرش يقرا بيانات طالب تاني.
- ESLint + Prettier + `tsc --noEmit` في CI على كل PR.

---

## مراحل التنفيذ

| المرحلة | المحتوى |
| --- | --- |
| 1. الأساس | المشروع، والدخول والأدوار، والموقع العام، والباقات، والاشتراكات، والدفع، وتعيين الطالب للمعلم |
| 2. الحصص المباشرة | أوقات فراغ المعلم، وتوليد الحصص، ومنع التعارض، وGoogle Meet، وزرار الدخول، والتذكيرات |
| 3. ما بعد الحصة | الحضور، والتقارير، والتقدم، وإشعارات الواتساب |
| 4. المكتبة والمناهج | الرفوف، والكتب، والصلاحيات، والبحث، وخطط الحفظ |
| 5. الإدارة والمالية (لوحة المشرف) | دفتر المستحقات، والكشوف الشهرية، والتقارير، والإحصائيات، والإعدادات |

---

## قواعد العمل على الريبو

- كل مرحلة في branch منفصل، وتتدمج بـ Pull Request.
- أي تغيير في قاعدة البيانات يبقى **migration جديد**، وممنوع نعدّل migration قديم.
- العمليات اللي بتغيّر بيانات بتعدي على use case جوه `modules/`، مش من الصفحة مباشرة.
- التواريخ بتتخزن UTC، وبتتعرض بالمنطقة الزمنية بتاعة المستخدم.
- المبالغ `numeric`، وممنوع `float`.
- أي نص بيظهر للمستخدم يتكتب في `messages/ar.json` و`messages/en.json`، مش جوه الكود.
- ممنوع نرفع أسرار أو مفاتيح على الريبو.
