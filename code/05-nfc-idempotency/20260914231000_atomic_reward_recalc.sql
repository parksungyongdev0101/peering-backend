begin;
create or replace function public.recalculate_school_rewards(p_school_id uuid)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare s record; total integer; results jsonb:='[]'; changed integer:=0;
begin
 for s in select id,name,coalesce(miso_balance,0) balance from public.students where school_id=p_school_id order by id for update loop
  select coalesce(sum(miso_delta),0)::integer into total from public.tag_events where student_id=s.id and school_id=p_school_id;
  if total<>s.balance then
   update public.students set miso_balance=total where id=s.id;
   if not found then raise insufficient_privilege;end if;
   changed:=changed+1;
  end if;
  results:=results||jsonb_build_array(jsonb_build_object('name',s.name,'old_balance',s.balance,'new_balance',total));
 end loop;
 return jsonb_build_object('total_students',jsonb_array_length(results),'changed',changed,'details',results);
end;
$$;
revoke all on function public.recalculate_school_rewards(uuid) from public,anon,authenticated;
grant execute on function public.recalculate_school_rewards(uuid) to service_role;
notify pgrst,'reload schema';
commit;
