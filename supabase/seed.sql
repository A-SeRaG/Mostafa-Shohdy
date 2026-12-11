-- Plans from the current prototype site (prices in EGP / month).
insert into public.plans (slug, name_ar, name_en, description_ar, description_en, sessions_per_week, session_minutes, price, sort_order)
values
  ('steady', 'بداية منتظمة', 'Steady', 'حلقتان أسبوعيًا لبناء عادة حفظ منتظمة.', '2 sessions a week, 25 minutes each', 2, 25, 1850, 1),
  ('companion', 'رفيق المراجعة', 'Companion', 'ثلاث حلقات أسبوعيًا تجمع الحفظ والمراجعة.', '3 sessions a week, 35 minutes each', 3, 35, 2850, 2),
  ('immersive', 'حلقة الإتقان', 'Immersive', 'خمسة لقاءات للمتابعة المكثفة خلال الأسبوع.', '5 sessions a week, 45 minutes each', 5, 45, 4200, 3)
on conflict (slug) do nothing;

insert into public.settings (key, value) values
  ('reschedule_policy', '{"max_per_period": 2, "min_notice_hours": 6, "no_show_counts": true}'),
  ('grace_days', '3')
on conflict (key) do nothing;
