# my_manager — as tuas finanças

Site pessoal (React + Vite) para ver e registar o dinheiro. Os dados ficam no Supabase com login, e só a tua conta (tabela `donos`) os pode ler.

## Páginas
- **Início** (assistente pessoal): saudação, pontuação do dia (rotinas, tarefas do dia e gasto dentro do limite) com mini gráfico e comparação com a semana passada, "A seguir" (calendário, tarefas com hora, prazos, subscrições a renovar), ações rápidas, "podes gastar X € por dia", prazos e exames com contagem decrescente, projetos, revisão da semana (domingo/segunda) e mapa do mês. Filtro por área (Pessoal, Universidade, JDC) no topo.
- **Projetos**: projetos por área com estado, prazo, cor, tarefas e notas com checklist (`- [ ]`); notas soltas. Tabelas `projetos` e `notas`.
- **Dinheiro**: o antigo Início (gastos do mês, orçamentos, saldo, amigos) + gráfico do ritmo do mês contra o orçamento.
- **Início**: o que gastaste no mês, por confirmar, para onde foi o dinheiro, como mudou o saldo de cada conta, amigos e últimos movimentos. Todas as secções abrem e fecham.
- **Movimentos**: pesquisa, filtros e edição (toca num movimento). `Dinheiro` (notas e moedas) está ao lado das contas do banco, e os levantamentos aparecem em `Todas`.
- **Amigos**: quanto enviaste/recebeste a cada pessoa e para que foi (categoria › subcategoria, ex.: Mobilidade › Uber noite).
- **Assistente**: escreve ou dita ("Uber 7,40 noite", "entrada 120 mesada", "recebi 6 da Ana do jantar"), confirma o cartão e corrige em conversa ("afinal foram 10", "é entrada", "foi ontem"). Responde a perguntas simples ("quanto gastei em Uber este mês?"), tudo no telemóvel, sem API paga. "Passei 90 do Revolut para a poupança" move dinheiro para a conta `Poupança Revolut` (também há `Poupança Santander`). Um movimento já adicionado abre para editar ao tocar no cartão.
- **Dia › Sono** e **/sono**: todas as manhãs escreves a que horas te deitaste e acordaste (ou só as horas) e, se quiseres, como dormiste. Mostra os últimos 7/30/90 dias em barras com a meta, média, noites na meta, falta de sono acumulada e a hora média a que te deitas. Tabela `sono` no Supabase (um registo por dia em que acordaste; meta em `preferencias.sono_meta`).
- **Mais**: importar o extrato do mês, tema, sair.

## Extratos novos
No PC (FINANCELAB): `python -m finlab site --month AAAA-MM` → `data/site/extrato_AAAA-MM.json` → no site, Mais › Importar extrato. Os movimentos repetidos são ignorados, e os registos que batem com o extrato deixam de contar a dobrar.

## Desenvolvimento
```
npm install
npm run dev     # http://localhost:5173
npm test        # testes do assistente (parser)
npm run build
```
Alojado na Vercel (projeto ligado a este repositório; cada push para `main` publica). O URL e a chave publicável do Supabase estão em `src/lib/config.js` (podem ser substituídos por `VITE_SUPABASE_URL` / `VITE_SUPABASE_KEY`).

Sem dados pessoais no repositório: os movimentos vivem só no Supabase.
