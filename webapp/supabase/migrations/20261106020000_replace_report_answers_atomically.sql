-- #411: report edits updated the date, deleted every answer and inserted the new rows as three
-- separate PostgREST calls. A failed insert left the report with no answers. This function does
-- all three in one transaction, so a failure keeps the old answers and the old date.
-- Caller: updateSiteInspectionAnswers in utils/supabase/queries.ts, with the service role, after
-- requireReportWriter. A human runs this file in the Supabase dashboard. Safe to run twice.

create or replace function public.replace_report_answers(
  p_response_id bigint,
  p_inspection_date date,
  p_answers jsonb
)
returns setof public.answers
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.form_responses
  set inspection_date = p_inspection_date
  where id = p_response_id and archived_at is null;

  if not found then
    raise exception 'Report not found or archived.' using errcode = 'P0002';
  end if;

  delete from public.answers where response_id = p_response_id;

  return query
  insert into public.answers (response_id, question_id, obs_value, obs_comm, is_hidden)
  select p_response_id, a.question_id, a.obs_value, a.obs_comm, coalesce(a.is_hidden, false)
  from jsonb_to_recordset(coalesce(p_answers, '[]'::jsonb))
    as a(question_id bigint, obs_value text, obs_comm text, is_hidden boolean)
  returning *;
end;
$$;

revoke all on function public.replace_report_answers(bigint, date, jsonb)
  from public, anon, authenticated;

grant execute on function public.replace_report_answers(bigint, date, jsonb)
  to service_role;

notify pgrst, 'reload schema';
