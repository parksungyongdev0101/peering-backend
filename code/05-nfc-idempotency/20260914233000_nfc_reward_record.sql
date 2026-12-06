begin;
alter table public.tag_events add column if not exists client_event_id uuid;
create unique index if not exists tag_events_teacher_client_event on public.tag_events(teacher_id,client_event_id) where client_event_id is not null;
create or replace function public.record_nfc_rewards(p_events jsonb)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare input jsonb; e public.tag_events%rowtype; s public.students%rowtype; b public.behaviors%rowtype;
 delta integer; total integer:=0; wanted_slug text; ids jsonb:='[]';
begin
 if auth.uid() is null then raise insufficient_privilege;end if;
 if jsonb_typeof(p_events) is distinct from 'array' or jsonb_array_length(p_events)=0 then raise invalid_parameter_value;end if;
 perform id from public.students where id in(select (v->>'student_id')::uuid from jsonb_array_elements(p_events) v) order by id for update;
 for input in select * from jsonb_array_elements(p_events) loop
  e:=jsonb_populate_record(null::public.tag_events,input);
  select * into s from public.students where id=e.student_id and school_id=e.school_id;
  if not found or e.card_id is not null then raise invalid_parameter_value;end if;
  if e.client_event_id is not null and exists(select 1 from public.tag_events where teacher_id=auth.uid() and client_event_id=e.client_event_id) then
   ids:=ids||to_jsonb(e.client_event_id);continue;
  end if;
  delta:=0;
  if e.card_subtype in ('positive_behavior','challenge_behavior') then
   wanted_slug:=e.card_subtype||coalesce('__'||(e.selected_value->>e.card_subtype),'');
   select * into b from public.behaviors where (school_id=e.school_id or (school_id is null and is_library is true)) and behaviors.slug in(wanted_slug,e.card_subtype)
    order by (behaviors.slug=wanted_slug) desc,(school_id=e.school_id) desc nulls last,id limit 1;
   delta:=coalesce(b.default_point,1);
   if e.card_subtype='challenge_behavior' and delta>0 then delta:=-delta;end if;
  end if;
  insert into public.tag_events(student_id,school_id,teacher_id,card_type,card_subtype,card_pack,selected_value,miso_delta,
   record_source,kind,is_sos,is_positive_behavior,tagged_at,synced,timetable_slot_id,current_period,current_subject,reward_mode,stamp_delta,client_event_id)
  values(s.id,s.school_id,auth.uid(),e.card_type,e.card_subtype,e.card_pack,coalesce(e.selected_value,'{}'),delta,
   'teacher','behavior',coalesce(e.is_sos,false),e.is_positive_behavior,coalesce(e.tagged_at,now()),true,e.timetable_slot_id,e.current_period,e.current_subject,'point',0,e.client_event_id);
  if delta<>0 then
   update public.students set miso_balance=coalesce(miso_balance,0)+delta where id=s.id;
   if not found then raise insufficient_privilege;end if;
  end if;
  total:=total+delta;
  if e.client_event_id is not null then ids:=ids||to_jsonb(e.client_event_id);end if;
 end loop;
 return jsonb_build_object('point',total,'acknowledged_ids',ids);
end;
$$;
revoke all on function public.record_nfc_rewards(jsonb) from public,anon;
grant execute on function public.record_nfc_rewards(jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
