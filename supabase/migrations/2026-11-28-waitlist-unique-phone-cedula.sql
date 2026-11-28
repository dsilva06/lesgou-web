-- Run once in Supabase → SQL Editor.
-- Rejects a second waitlist signup with the same phone or cédula (email was already unique).

-- 1) If this returns rows, two signups already share a phone or cédula.
--    Delete the extra one(s) first, otherwise step 2 fails.
select 'phone' as field, regexp_replace(regexp_replace(phone, '^\+?([0-9]+)\s+0*', '\1'), '[^0-9]', '', 'g') as value, count(*), array_agg(email order by created_at) as emails
from public.waitlist group by 2 having count(*) > 1
union all
select 'cedula', regexp_replace(cedula, '[^0-9]', '', 'g'), count(*), array_agg(email order by created_at)
from public.waitlist where cedula is not null group by 2 having count(*) > 1;

-- 2) The rules themselves.
create unique index if not exists waitlist_phone_unique on public.waitlist
  (regexp_replace(regexp_replace(phone, '^\+?([0-9]+)\s+0*', '\1'), '[^0-9]', '', 'g'));
create unique index if not exists waitlist_cedula_unique on public.waitlist
  (regexp_replace(cedula, '[^0-9]', '', 'g')) where cedula is not null;
