-- Rows returned = problems: a foreign key no index covers, money kept as a float.
select 'no index for ' || c.conrelid::regclass || ' (' || (select string_agg(a.attname, ', ' order by a.attnum) from pg_attribute a where a.attrelid = c.conrelid and a.attnum = any (c.conkey)) || ')' as problem
from pg_constraint c join pg_namespace n on n.oid = c.connamespace
where c.contype = 'f' and n.nspname not in ('pg_catalog', 'information_schema')
  and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and i.indpred is null
                  and (string_to_array(i.indkey::text, ' ')::int2[])[1:cardinality(c.conkey)] @> c.conkey)
union all
select 'money or rate kept as ' || data_type || ': ' || table_schema || '.' || table_name || '.' || column_name
from information_schema.columns
where table_schema not in ('pg_catalog', 'information_schema') and data_type in ('real', 'double precision')
  and column_name ~* '(amount|price|salary|(^|_)fee|(^|_)rate|total|balance|cost)'
order by 1;
