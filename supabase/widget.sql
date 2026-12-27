-- Widget do iPhone: uma chave só de leitura, criada no site em Mais. Aqui fica só o hash; a chave nunca é guardada.
create table if not exists public.widget_chaves (
  hash text primary key check (hash ~ '^[0-9a-f]{64}$'),
  criado timestamptz not null default now(),
  usado_em timestamptz
);
alter table public.widget_chaves enable row level security;
drop policy if exists widget_chaves_dono on public.widget_chaves;
create policy widget_chaves_dono on public.widget_chaves for all to authenticated using (e_dono()) with check (e_dono());
revoke all on public.widget_chaves from anon;
grant select, insert, delete on public.widget_chaves to authenticated;

-- Com uma chave válida devolve só o que o widget precisa (sem descrições nem nomes de pessoas). Sem ela devolve null.
create or replace function public.widget_dados (p_chave text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare h text := encode(sha256(convert_to(coalesce(p_chave, ''), 'UTF8')), 'hex');
begin
  update public.widget_chaves set usado_em = now() where hash = h;
  if not found then return null; end if;
  return jsonb_build_object(
    'movimentos', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'data', data, 'conta', conta, 'valor_c', valor_c, 'impacto_c', impacto_c, 'categoria', categoria, 'subcategoria', subcategoria, 'origem', origem, 'liga_a', liga_a, 'confirmado', confirmado, 'criado', criado) order by data desc, id desc), '[]') from public.movimentos),
    'saldos', (select coalesce(jsonb_agg(to_jsonb(s)), '[]') from public.saldos s),
    'reais', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'conta', conta, 'quando', quando, 'valor_c', valor_c) order by quando), '[]') from public.saldos_reais),
    'orcamentos', (select coalesce(jsonb_agg(to_jsonb(o)), '[]') from public.orcamentos o),
    'tarefas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'titulo', titulo, 'data', data, 'hora', hora, 'area', area, 'projeto', projeto, 'tipo', tipo, 'estado', estado, 'prioridade', prioridade, 'feito', feito, 'feito_em', feito_em)), '[]') from public.tarefas where not feito or data >= current_date - 14 or feito_em >= now() - interval '14 days'),
    'rotinas', (select coalesce(jsonb_agg(to_jsonb(r)), '[]') from public.rotinas r),
    'feitos', (select coalesce(jsonb_agg(to_jsonb(f)), '[]') from public.rotina_feitos f where dia >= current_date - 14),
    'projetos', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nome', nome, 'area', area, 'estado', estado, 'prazo', prazo)), '[]') from public.projetos),
    'calendarios', coalesce((select valor from public.preferencias where chave = 'calendarios'), '[]')
  );
end $$;
revoke all on function public.widget_dados (text) from public;
grant execute on function public.widget_dados (text) to anon, authenticated;
