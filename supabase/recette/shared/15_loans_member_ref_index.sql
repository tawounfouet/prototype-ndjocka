begin;
do $guard$
begin
 if to_regclass('public.ndjocka_loans') is null
 or (select count(*) from public.ndjocka_loans) <> 2
 or exists(select 1 from public.ndjocka_loans where dataset_kind <> 'synthetic_recette')
 then raise exception 'REFUSED: expected two synthetic-only loans';
 end if;
end;
$guard$;
create index if not exists ndjocka_loans_member_ref_idx
 on public.ndjocka_loans(member_ref);
commit;