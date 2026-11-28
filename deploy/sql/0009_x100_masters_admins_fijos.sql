-- 0009 · Admins fijos por empresa (aplicada en producción 2026-11-28).
-- Un admin es quien declara rol owner/primary_owner/admin O quien está en x100_masters.admins (por hash de persona,
-- nunca correo). equipo y origenes se parcharon en el punto donde calculan v_admin.
create table if not exists x100_masters.admins (
  empresa uuid not null references x100_masters.empresas(id),
  persona text not null check (persona ~ '^[0-9a-f]{64}$'),
  nota text,
  creado timestamptz not null default now(),
  primary key (empresa, persona)
);
alter table x100_masters.admins enable row level security;
revoke all on x100_masters.admins from anon, authenticated;
-- En equipo y origenes, después del select que llena v_admin:
--   v_admin := coalesce(v_admin, false) or exists (select 1 from x100_masters.admins a where a.empresa = v_empresa and a.persona = v_persona);
-- Alta de un admin (persona = sha256('x100-masters:' || correo en minúsculas)):
--   insert into x100_masters.admins (empresa, persona, nota) values ('<empresa uuid>', '<hash>', '<Nombre>');
