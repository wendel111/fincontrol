# FinControl 3.0.1 — Relatório técnico

## Causas reais encontradas
1. **Causa principal (cartões, transações, importação "sem dados")**: `getFilteredTransactions()` (ui.js) usava `currentPaymentMethod`, variável que não existia mais (o filtro Pix/Débito/Crédito passou a usar `window.__fcPaymentMethod`). Todo `renderApp()` lançava erro na primeira etapa: os dados **eram gravados** no localStorage, mas nenhuma tela atualizava e o formulário não limpava. Reproduzido antes da correção (cartão: 1 no storage / 0 na tela; transação idem). A importação também restaurava os dados, mas a tela quebrava ao recarregar.
2. Aba de filtro Pix/Débito/Crédito chamava `renderApp()` inexistente em app.js (ReferenceError).
3. Lista de cartões do formulário de transação não atualizava ao criar cartão depois de escolher "Crédito".
4. **Regra financeira**: parcelas históricas (`historicalOnly`) eram somadas como saída de caixa no painel (saldo R$ 2.800 em vez de R$ 3.000 no caso testado). Agora excluídas. **Muda o saldo de quem tem parcelas passadas cadastradas.**
5. Painel usava data UTC (`toISOString`) para "hoje": à noite no Brasil, receitas do dia seguinte contavam antecipadamente. Agora data local.
6. Backup antigo não exportava `fincontrol_salary_plan`, `fincontrol_accounts`, `fincontrol_assets`; importação não validava itens, não pedia confirmação e usava alert de sucesso sem conferir.
7. Falhas silenciosas: leitura de JSON corrompido derrubava o app; gravação com armazenamento cheio deixava memória e localStorage divergentes; uma falha de render apagava a tela toda; duas abas abertas sobrescreviam dados uma da outra.
8. sw.js: cache-first sem estratégia de atualização (JS/HTML antigo preso até alguém mudar o nome do cache).

## Arquivos modificados
index.html (módulos app, backup, cards, goals, storage, transactions, ui, cards/ui + novo core/store.js), sw.js, LEIA-ME.txt; novos: _headers, RELATORIO-TECNICO.md. manifest e ícones intactos.

## O que foi feito
- Correção das causas 1–5; renderização por etapas isoladas; camada única de leitura/gravação (valor ilegível é preservado em cópia `fincontrol_unreadable_*`, nunca sobrescrito em silêncio; gravação só altera a memória se o localStorage aceitar).
- Backup: formato compatível com o anterior + `_fincontrol`; importa formato antigo, `{data:{}}` e `goals`; valida tudo antes; confirma com contagens; guarda cópia dos dados atuais (`fincontrol_backup_pre_import`); grava de forma atômica com reversão e confere; mensagem de sucesso só após conferir; aceita o mesmo arquivo de novo.
- Sincronização entre abas (evento `storage`).
- SW: rede primeiro para HTML/JS (cai no cache offline/lento), versionado, apaga só caches `fincontrol-pwa-*` antigos, nunca toca no localStorage; aviso "Nova versão disponível" (não recarrega sozinho); `_headers` para Netlify.
- Nenhuma migração de dados; nenhum dado é apagado na inicialização.

## Testes executados (Playwright/Chromium, contexto isolado, offline de CDN)
- Reprodução na versão original: cartão 1/0, transação 1/0, form não limpava, erro `currentPaymentMethod`; `renderApp is not defined` na aba Pix; select de cartões vazio; saldo R$ 2.800 (histórico). **Corrigidos** (saldo R$ 3.000).
- Versão corrigida: PASS — cadastrar cartão e ver na lista; cadastrar receita e ver na lista; persistência após recarregar; aba Pix sem erro; exportar (inclui salaryPlan/accounts); limpar storage de teste; importar e dados reaparecem na UI; JSON inválido recusado sem alterar dados; mesmo arquivo aceito novamente.

## NÃO executados (não declaro como funcionando)
- Editar/excluir cartão pela UI; despesas Pix/débito/crédito completas; compra parcelada em fatura/limite; pagamento de fatura; aportes de metas (a regra não foi alterada, mas não foi testada); persistência com fechamento real do navegador; sincronização entre abas; JSON corrompido/armazenamento cheio; teste de fuso horário; ciclo do Service Worker (instalar, publicar versão, offline); teste em Android real e na Netlify.
- Importar para backup antigo (formato legado) só foi validado por leitura do código.

## Limitações
- Se o armazenamento encher no meio de "pagar fatura", pode ficar parcialmente gravado (raro).
- A cópia `fincontrol_backup_pre_import` não tem botão de restauração na tela.
- Chart.js continua vindo de CDN (gráficos exigem internet).

---
# 3.2.0 — Interface mobile (resumo técnico)
## Mudanças
- index.html: novas seções `analytics-section`, `planning-section`, `more-section`; Início reescrito (módulo `modules/home/ui.js`); `modules/analytics/ui.js` (período); `modules/planning/ui.js` refeito para celular; `modules/planning/engine.js` ganhou listas (`openBills`, `openInvoices`, `priorBills/Invoices`, `monthIncomes`, `futureInstallments`) e `dueText/daysUntil` — regras de cálculo inalteradas.
- ui.js: relatório mensal, resumo inteligente, insights e formas de pagamento passam a usar o mês das Análises (padrão: mês atual). Antes o "Resumo do mês" mostrava todo o histórico quando nenhum mês estava filtrado.
- charts.js: gráficos de receitas x despesas e categorias filtram pelo mês das Análises; evolução mostra até 12 meses até o mês escolhido; o período é lembrado ao trocar de tema.
- CSS: navegação 5 itens (+ side-only no desktop), correções de overflow (Cartões, Metas), formulário e lista de transações responsivos.
- sw.js VERSION 3.2.0; meta fincontrol-build 3.2.0; APP_VERSION 3.2.0. Manifesto, ícones e _headers inalterados.
## Verificado (Playwright/Chromium, dados de teste isolados, CDN bloqueada)
- 360, 390, 430 e 1280 px: sem rolagem horizontal em Início, Análises, Planejamento, Transações, Cartões, Metas, Ajustes e Mais; navegação inferior não cobre o fim do conteúdo; sem erros de JS.
- Fluxos: Nova transação pelo Início (persiste, saldo não muda se pendente); Ver todas / Ver planejamento; acordeões mantêm estado; pagar conta e pagar fatura (saldo −R$ 400); botões de mês lado a lado (40 px); troca de mês; exportar backup, apagar transações e importar (14 transações e 2 cartões restaurados); persistência após recarregar.
- Regras financeiras (cenários 1–7 da especificação anterior + histórico/cartão excluído/atrasada): todas passam.
- Gráficos: dados conferidos com um stub de Chart.js (filtro por mês correto; gráficos só existem na aba Análises).
## NÃO verificado
- Aparência real dos gráficos (Chart.js vem de CDN e não carregou no ambiente de teste), Android real/Chrome instalado, ciclo de atualização do Service Worker, tema claro além do Planejamento, teclado virtual sobre formulários, acessibilidade com leitor de tela.
- Limites: ao trocar o mês nas Análises, a aba Transações não é afetada (filtros independentes).
