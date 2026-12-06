# Vericidade — zeladoria urbana com relatos verificados (MVP)

MVP acadêmico da disciplina **Prática Profissional e Inserção Comunitária II**
(Análise e Desenvolvimento de Sistemas, Unoesc, 2026).

O cidadão fotografa um problema na rua (buraco, lâmpada apagada, lixo, árvore
caída), o app confere se a foto e o local são confiáveis e a prefeitura recebe
o relato numa fila com prioridade. Depois do serviço, o cidadão vê a foto do
depois e confirma ou contesta.

> **Aviso:** trabalho acadêmico em construção. Todos os dados são fictícios.
> Não é um canal oficial e não tem vínculo com a Prefeitura de Maravilha nem
> com o gov.br. Não envie dados pessoais reais.

## Telas

| Caminho | O que é |
|---|---|
| `/` | Página de apresentação com o app dentro de um celular e QR code |
| `/app/` | App do cidadão (PWA): aviso, entrada simulada, câmera, mapa, protocolo, acompanhamento e avaliação |
| `/painel/` | Painel da prefeitura: fila de triagem, verificações, prioridade, ordens de serviço e registro pelo atendente |
| `/requisitos/` | Situação de cada requisito da Etapa 1 no MVP |
| `/resultados/` | Resultados da avaliação (questionário SUS, tempo de registro, selos) |

## Como funciona sem loja de aplicativos

É um site que se comporta como app (PWA). No celular abre direto na tela do
app e pode ser instalado na tela inicial; no computador aparece dentro de uma
moldura de celular. A localização real de quem testa nunca sai do aparelho: o
relato é colocado num ponto fictício de Maravilha (SC).

## Tecnologias

- Next.js 16 (exportação estática) e Tailwind CSS 4
- Leaflet com mapas do OpenStreetMap
- Supabase (PostgreSQL) para juntar os dados de todos os testadores
- Hospedagem no GitHub Pages (branch `gh-pages`, com o site já gerado)

## Rodar localmente

```bash
npm install
npm run dev
```

Sem configuração, os dados ficam só no navegador (modo local). Para usar o
banco compartilhado, crie um projeto no Supabase, rode
`supabase/esquema.sql` no SQL Editor e crie um arquivo `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://<projeto>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<chave publishable/anon>
```

## Publicar no GitHub Pages

O site é gerado na máquina (com o `.env.local`, se houver) e enviado para a
branch `gh-pages`:

```bash
NEXT_PUBLIC_BASE_PATH=/vericidade npm run build
touch out/.nojekyll
cd out && git init -q -b gh-pages && git add -A && git commit -qm "Publicar" && git push -f https://github.com/weschenfelder/vericidade.git gh-pages
```
