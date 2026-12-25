-- Rows returned = problems. Tables with the company column must force row security; the runtime role must not get round it.
-- Exceptions: a table comment starting with 'no-row-security:' and the reason.
with t as (
  select c.oid, n.nspname || '.' || c.relname as name, c.relrowsecurity, c.relforcerowsecurity, c.relowner, a.attnotnull,
         coalesce(obj_description(c.oid, 'pg_class'), '') ~ '^no-row-security:\s*\S' as excused
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  join pg_attribute a on a.attrelid = c.oid and a.attname = :'column' and not a.attisdropped
  where c.relkind in ('r', 'p') and n.nspname not in ('pg_catalog', 'information_schema')
), r as (select oid, rolname, rolsuper, rolbypassrls from pg_roles where rolname = :'role')
select name || ': row security is ' || case when not relrowsecurity then 'off' else 'not forced (the owner skips it)' end from t where not excused and not (relrowsecurity and relforcerowsecurity)
union all select name || ': no policy, so nobody sees a row' from t where relrowsecurity and not exists (select 1 from pg_policy p where p.polrelid = t.oid)
union all select t.name || ': policy "' || p.polname || '" lets everything through' from t join pg_policy p on p.polrelid = t.oid
  where p.polpermissive and pg_get_expr(coalesce(p.polqual, p.polwithcheck), p.polrelid) = 'true'
union all select name || ': ' || :'column' || ' may be empty' from t where not attnotnull and not excused
union all select 'role ' || rolname || ' is a superuser or skips row security' from r where rolsuper or rolbypassrls
union all select 'role ' || r.rolname || ' owns ' || t.name from r join t on t.relowner = r.oid
union all select 'runtime role ' || :'role' || ' does not exist in this database' where not exists (select 1 from r)
order by 1;
