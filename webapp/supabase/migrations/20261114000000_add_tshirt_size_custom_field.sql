-- A human applies this file in the Supabase dashboard before the acceptance check.
insert into public.person_field_definitions
  (key, label, field_type, options, required, visibility, member_editable, allow_other, sort_order)
select 'tshirt_size', 'T-shirt size', 'select', array['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'],
       false, 'member', true, false, coalesce(max(sort_order), 0) + 1
from public.person_field_definitions
on conflict (key) do nothing;
