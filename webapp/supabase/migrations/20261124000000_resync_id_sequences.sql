-- #553: production rows were bulk imported with explicit ids, and the identity and serial
-- sequences were not moved past them. The next insert then got an id that was already used,
-- and Add Site showed "A site with this name already exists." for a new name.
-- This moves each sequence of a public table column to at least max(column). It never lowers
-- a sequence, so a second run changes nothing.
do $$
declare
  target record;
  max_value bigint;
  sequence_last bigint;
  sequence_called boolean;
begin
  for target in
    select format('%I.%I', namespace.nspname, class.relname) as table_name,
           attribute.attname as column_name,
           pg_get_serial_sequence(format('%I.%I', namespace.nspname, class.relname), attribute.attname) as sequence_name
    from pg_attribute attribute
    join pg_class class on class.oid = attribute.attrelid
    join pg_namespace namespace on namespace.oid = class.relnamespace
    where namespace.nspname = 'public'
      and class.relkind in ('r', 'p')
      and attribute.attnum > 0
      and not attribute.attisdropped
      and pg_get_serial_sequence(format('%I.%I', namespace.nspname, class.relname), attribute.attname) is not null
  loop
    execute format('select max(%I)::bigint from %s', target.column_name, target.table_name) into max_value;
    execute format('select last_value, is_called from %s', target.sequence_name) into sequence_last, sequence_called;
    -- When is_called is false, nextval returns last_value itself, so last_value = max is still behind.
    if max_value is not null
       and (max_value > sequence_last or (max_value = sequence_last and not sequence_called)) then
      perform setval(target.sequence_name, max_value, true);
    end if;
  end loop;
end
$$;
