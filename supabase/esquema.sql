-- Vericidade MVP: banco no Supabase (somente dados fictícios de teste).
-- Cole este arquivo no SQL Editor do projeto e execute uma vez.
--
-- As políticas abaixo deixam qualquer visitante ler, criar e atualizar
-- relatos. Isso é aceitável aqui porque é um MVP acadêmico com dados
-- fictícios; um sistema real exigiria autenticação e políticas por papel.

create extension if not exists pgcrypto with schema extensions;

create sequence if not exists protocolo_seq start 124;

create table if not exists ocorrencias (
  numero      bigserial primary key,
  protocolo   text unique,
  recebida_em timestamptz not null default now(),  -- horário oficial (RNF004)
  dados       jsonb not null,
  foto        text,
  foto_depois text
);

create or replace function definir_protocolo() returns trigger
language plpgsql as $$
begin
  if new.protocolo is null then
    new.protocolo := 'VRC-2026-' || lpad(nextval('protocolo_seq')::text, 6, '0');
  end if;
  return new;
end $$;

drop trigger if exists trg_protocolo on ocorrencias;
create trigger trg_protocolo before insert on ocorrencias
  for each row execute function definir_protocolo();

create table if not exists avaliacoes (
  id        uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  dados     jsonb not null
);

alter table ocorrencias enable row level security;
alter table avaliacoes  enable row level security;

drop policy if exists "leitura" on ocorrencias;
drop policy if exists "insercao" on ocorrencias;
drop policy if exists "atualizacao" on ocorrencias;
drop policy if exists "leitura" on avaliacoes;
drop policy if exists "insercao" on avaliacoes;

create policy "leitura"     on ocorrencias for select to anon using (true);
create policy "insercao"    on ocorrencias for insert to anon with check (true);
create policy "atualizacao" on ocorrencias for update to anon using (true) with check (true);
create policy "leitura"     on avaliacoes  for select to anon using (true);
create policy "insercao"    on avaliacoes  for insert to anon with check (true);

grant select, insert, update on ocorrencias to anon;
grant select, insert on avaliacoes to anon;
grant usage, select on sequence protocolo_seq, ocorrencias_numero_seq to anon;

-- "Apagar meus dados de teste": o aparelho manda o próprio segredo; o banco
-- calcula o resumo e apaga só o que tem aquele resumo. O segredo nunca é
-- guardado, e o resumo sozinho não permite apagar nada.
create or replace function apagar_meus_dados(p_segredo text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id text := left(encode(digest(p_segredo, 'sha256'), 'hex'), 16);
begin
  delete from ocorrencias where dados->>'dispositivoId' = v_id;
  delete from avaliacoes  where dados->>'dispositivoId' = v_id;
end $$;

grant execute on function apagar_meus_dados(text) to anon;
