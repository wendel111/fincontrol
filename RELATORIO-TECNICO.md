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

---
# 3.4.0 — Cartões (resumo técnico)
## Alterações (localizadas sobre o 3.3.0)
- index.html, módulo `modules/cards/format.js`: `inkFor` usava limiar de luminância 0,5 (texto branco em cores médias, ex.: âmbar, ~2:1). Novo `cardTones(hex)` escolhe o texto de maior contraste e calcula o fim do degradê (se afasta do texto, o contraste não cai). `inkFor` continua exportado.
- `modules/cards/ui.js`: novo `cardVisual` (rótulo acessível, `role="radio"`, tabindex itinerante), `handleKeydown` (setas/Home/End/Enter/Espaço; setas nas abas), `selectCard` mantém o foco e rola até os detalhes só se ficarem fora da tela; abas com `role=tab/tabpanel`, botões com nome acessível, `aria-pressed` nas cores, erros com `role="alert"`.
- CSS: bloco final "FinControl 3.4 — Cartões" (cartão, prévia como mini cartão, detalhes, foco visível, redução de movimento).
- Não alterados: engine, service, formato dos dados, navegação, tema geral, personalização do nome.
- Versão 3.4.0 em sw.js, meta `fincontrol-build` e `APP_VERSION`.
## Verificado (Playwright/Chromium, dados de teste isolados, CDN bloqueada)
- Criar cartão com cor (salvo com as mesmas chaves do original), editar nome/cor, prévia e cartão exibem a cor salva.
- Troca de cartão por clique, setas, Home/End e Espaço; abas por clique e seta; pagar fatura (saldo −R$ 400) e reabrir (saldo restaurado); excluir: cancelar mantém, confirmar exclui e preserva as transações.
- 360, 390, 430 e 1280 px, tema escuro e claro: sem rolagem horizontal e sem texto cortado nos cartões; sem erros de JS.
- Contraste: mínimo 4,58:1 em 30.000 cores aleatórias; regras financeiras (testes anteriores) seguem passando.
## NÃO verificado
- Leitor de tela real (NVDA/TalkBack/VoiceOver); apenas atributos e navegação por teclado foram testados.
- Android real e ciclo de atualização do Service Worker; backup/importação com a nova versão (nenhuma chave de dados mudou).

---
# 3.5.0 — Tema claro, saudação e navegação
## Alterações (localizadas sobre o 3.4.0)
- index.html: `SECTION_META` passou a ser atribuído antes de `setupNavigation()`. Antes, o primeiro `activateSection` rodava sem os metadados e o título inicial ficava "Visão geral"; a saudação só aparecia após trocar de aba.
- Saudação neutra: sem nome salvo, o título é "Olá!" (antes "Seu resumo"); com nome, "Olá, [nome]!". O nome continua em `fincontrol_profile_name`, somente neste aparelho.
- Tokens do tema claro ajustados (`--green`, `--yellow`, `--orange`, `--success`, `--warning`, `--info`), com correções específicas para tags de fatura, parcelamento, cartões de indicadores e percentuais de metas.
- `meta[name="theme-color"]` inicial agora é definido pelo tema salvo no script do `<head>`; o toggle continua atualizando a barra do navegador.
- Aviso de nova versão: removido o estilo embutido escuro (`#1C293B`); agora usa `--surface-raised`, `--text-primary`, `--primary`, fica acima da navegação inferior e respeita `env(safe-area-inset-bottom)`.
- Toasts também respeitam a área segura; rótulos de selects longos encurtados para não truncar em telas de 360 px.
- Nenhuma mudança em engine, cálculos, chaves de dados ou formato de backup.
- Versão 3.5.0 em sw.js, meta `fincontrol-build` e `APP_VERSION`.
## Verificado (Chromium, iframes em 360/390/430 px e 1280 px)
- Contraste calculado em todas as seções (Início, Transações, Cartões, Análises, Planejamento, Metas, Ajustes e Mais) no tema claro: nenhum texto abaixo de 4,5:1 (3:1 para texto grande).
- Saudação: "Olá!" sem nome e "Olá, Felipe Silva!" com nome, já no primeiro carregamento; salvar em Ajustes atualiza sem recarregar; tema e nome persistem após reload.
- Apagar todos os dados remove o nome e as chaves financeiras, mantém o tema e volta a "Olá!".
- Navegação inferior com 5 destinos e "Mais" com os 3 restantes; barra lateral desktop com 7 destinos e "Mais" oculto.
- Sem rolagem horizontal e sem conteúdo coberto pela barra inferior ao final de cada seção; aviso de nova versão visível acima da barra nos dois temas.
## NÃO verificado
- Aparelho Android/iOS real e ciclo real de atualização do Service Worker.
- Leitor de tela real; apenas contraste, foco e navegação por teclado foram conferidos.

---

# 3.6.0 — Recorrências, primeiro acesso e comprovantes
## Alterações (localizadas sobre o 3.5.0)
- Novos módulos no bundle único `index.html`: `modules/ui/sheet.js`, `modules/recurring/service.js`, `modules/recurring/ui.js`, `modules/onboarding/ui.js` e `modules/receipt/ui.js`.
- Novas chaves locais em `core/schema.js`: `fincontrol_salary_rules`, `fincontrol_recurring_expenses` e `fincontrol_onboarding`. `fincontrol_salary_plan` continua existindo e intocado.
- Recorrências não criam um tipo novo de transação: geram transações normais com `recurrenceId`, `recurrenceKind` e `recurrenceMonth`, preservando cálculos, faturas, extrato e backup.
- Geração idempotente apenas do mês corrente; meses anteriores exigem confirmação com a lista exata de meses/datas; exclusão de uma ocorrência grava o mês em `skippedMonths` para não recriá-la.
- Salário futuro é projetado virtualmente (`projected: true`) em `modules/planning/ui.js`; `modules/planning/engine.js` passou a tratá-lo como pendente, então nunca entra no saldo real.
- `backup.js`: novos campos opcionais `salaryRules` e `recurringExpenses` com validação leve. O nome de exibição e o estado de onboarding não entram no backup; fotos não são armazenadas.
- `app.js`: salvamento do nome refatorado em `applyProfileName`, usado pelo painel, pela sugestão e por Ajustes; `applyTransactionDraft` preenche o formulário a partir do comprovante.
- Tesseract.js 5.1.1 vendorizado em `vendor/tesseract/` (JS, worker, core WASM e português). O script só é carregado ao tocar em "Ler comprovante"; a imagem é processada no navegador e descartada ao fechar.
- CSS 3.6 para atalhos, painéis deslizantes, cartões de recorrência, lote, CSV, boas-vindas e OCR. Modais acima dos painéis e toasts acima de ambos.
- Versão 3.6.0 em `sw.js`, `meta fincontrol-build`, `APP_VERSION`, Ajustes, LEIA-ME e `_headers` para cache imutável de `vendor/`.

## Verificado (Chromium, servidor HTTP local)
- Sem erros de console no carregamento nem após reload.
- Primeiro acesso: painel dispensável, nome salvo e saudação atualizada; após reload o painel não volta. Com dados existentes e sem nome, aparece apenas a sugestão discreta, que abre o modal e salva.
- Salário recorrente: criação gera uma única transação no mês, marcada "A receber"; reload não duplica; pausa/retomada mantém o histórico; edição do valor altera só a regra (3.200) e preserva a ocorrência já criada (3.000).
- Projeção: meses futuros mostram o salário virtual uma vez por mês, sem gravar transações futuras. Mês atual mostra o valor pendente.
- Despesa fixa: geração pendente, cartão opcional e tombstone na exclusão (o mês excluído não volta após reload). Início no passado mostra confirmação com out/2026 e nov/2026 antes de criar out, nov e dez.
- Lote: linhas, revisão e salvamento; CSV com cabeçalho, mapeamento automático, uma linha válida importada, uma inválida e uma duplicada ignoradas, com aviso na revisão.
- OCR local: nenhum arquivo do Tesseract é baixado ao abrir o painel; só após "Ler comprovante". A imagem de teste foi reconhecida ("VALOR R$ 27,90", "DATA 09/12/2026") e o valor/data/descrição preencheram o formulário. Nenhuma requisição para domínio externo.
- Backup: exportação contém `salaryRules` e `recurringExpenses`, não contém onboarding nem nome; importação mostra contagens, restaura e marca o onboarding como visto, sem reabrir o painel de boas-vindas.
- "Apagar todos os dados" remove as chaves novas e o nome, conforme o texto da interface.

## NÃO verificado
- Câmera real de celular (o teste usou imagem escolhida) e precisão do OCR em fotos reais de cupons amassados/escuros.
- iOS/Safari e Android reais; ciclo de atualização do Service Worker e uso offline do OCR após o primeiro download.
- Sem Node.js/Python disponível no ambiente: a validação foi feita no navegador, não por suíte automatizada.

---
# 3.7.0 — Visual "escuro premium" (resumo técnico)
## Alterações
- index.html: novo bloco CSS final "FinControl 3.7 — visual escuro premium" (fundo grafite quase preto, destaque verde-limão, roxo como cor secundária, números em Space Grotesk, barra de navegação flutuante no celular, listas e etiquetas mais limpas). Fonte Space Grotesk adicionada ao link do Google Fonts.
- O tema claro mantém suas cores; recebe só a estrutura nova (barra flutuante, raios, tipografia dos números).
- Versão 3.7.0 em sw.js, meta `fincontrol-build`, `APP_VERSION` e Ajustes.
- Não alterados: JavaScript, regras financeiras, formato dos dados, IDs e classes do HTML.
## Verificado (Playwright/Chromium, 390 px, dados de teste isolados, CDN bloqueada)
- Início, Transações, Cartões, Análises, Metas e Mais nos temas escuro e claro: sem erros de JS, sem rolagem horizontal visível.
## NÃO verificado
- Gráficos (Chart.js não carregou no ambiente de teste), Android real, desktop, ciclo de atualização do Service Worker.

---
# 3.7.1 — Estrutura no estilo de banco digital
## Alterações (apresentação; regras financeiras e dados intactos)
- Início: botão grande "Nova transação" virou linha de atalhos (Nova, Cartões, Planejar, Metas); vencimentos com o dia em destaque e transações recentes com ícone de categoria.
- Transações: formulário "Nova transação" recolhido (abre pelo botão +, pelo atalho do Início e ao editar); lista estilo extrato, agrupada por dia com o total do dia (quando ordenada por data); linha compacta com ícone, categoria · meio de pagamento, valor e etiqueta (Paga, Pendente, Vencida, Na fatura, Recebida, A receber); ações aparecem ao tocar na linha; filtros em uma linha de chips; aviso longo do filtro escondido; recorrentes abaixo da lista.
- "Vencida" e "Na fatura" são só rótulos calculados na tela (despesa não paga com data passada; compra no crédito não paga). Nada é gravado.
## Verificado (Playwright/Chromium, 390 px, temas escuro e claro)
- Abrir formulário pelo Início, adicionar despesa, marcar como paga pela linha, editar (preenche e abre o formulário), excluir com confirmação; cabeçalhos de dia somem ao ordenar por valor; sem erros de JS.

---
# 4.0.0 — Crescimento: mais gente usando
## Mudanças
- **Início**: novo cartão "Quanto posso gastar" no topo. Mostra o valor por dia e o total livre até o fim do mês. O cálculo é a projeção já existente do planejamento (saldo − reservas em metas + a receber − contas/faturas do mês) dividida pelos dias restantes. Quando fica negativo, mostra quanto falta.
- **Proteção dos dados** (`modules/safety/ui.js`): pede `navigator.storage.persist()` e mostra o status em Ajustes. Mostra "Último backup: …" e um lembrete no Início quando há dados e nenhum backup há 7 dias ou mais (adiável por 3 dias). Ganhou o botão "Enviar backup", que usa o compartilhar do celular quando o aparelho suporta.
- `backup.js`: exportação separada em `buildBackup()`. Novos `shareBackup`, `lastBackupAt`, `markBackupDone`, `restoreFromPayload` e `dataFingerprint`. O formato do arquivo não mudou.
- **Chart.js 4.4.1 vendorizado** em `vendor/chartjs/` e pré-cacheado no SW. Os gráficos agora funcionam offline e não dependem mais da CDN.
- **Lançamento rápido** (`modules/quickadd/ui.js`): o botão "Nova" do Início abre um painel com Gastei/Recebi, valor, categoria, forma (Pix/Débito/Dinheiro) e Hoje/Ontem. Crédito, parcelas e outras datas vão para o formulário completo.
- **Primeiro acesso em 3 passos**: saldo atual (vira a receita "Saldo inicial"), salário e contas fixas (formulários já existentes) e nome.
- **Importar extrato** (`modules/statement/`): CSV da conta e do cartão Nubank, OFX e CSV genérico com colunas de data e valor. Abre uma prévia com categoria sugerida. Itens repetidos (por `importId` ou data+valor+descrição) e pagamentos de fatura/estornos vêm desmarcados. Compras do cartão viram despesa no crédito do cartão escolhido. Campos novos e aditivos na transação: `importId` e `imported`.
- **Nuvem opcional** (`modules/cloud/sync.js`, `supabase/schema.sql`, `NUVEM.md`): login por link no e-mail, sem senha. Uma cópia completa (formato do backup) por usuário, protegida por RLS. Enviada 4 s depois de cada mudança e baixada ao abrir. Se os dois lados mudaram, a pessoa escolhe qual manter. Fica desligada enquanto `window.FC_CLOUD` estiver vazio.
- **Páginas novas**: `sobre.html` (página inicial) e `privacidade.html`. Também `DIVULGACAO.md`.
- Versão 4.0.0 em sw.js, meta `fincontrol-build` e `APP_VERSION`.
## Verificado (Playwright/Chromium, dados de teste isolados)
- 360, 390 e 430 px: sem rolagem horizontal em Início, Transações, Cartões, Análises, Planejamento, Metas, Ajustes e Mais. Sem erros de JS. Tema claro e escuro do Início conferidos.
- Quanto posso gastar: R$ 2.500 livres em 13 dias dá R$ 192,30 por dia. Caso negativo ("Faltam R$ 500,00").
- Backup: lembrete some depois de exportar; status "hoje". Exportar → limpar → importar preserva `importId`/`imported`.
- Lançamento rápido: valida valor vazio, grava despesa/receita, "Ontem", esconde a forma de pagamento para receita e abre o formulário completo.
- Primeiro acesso: o saldo inicial entra no saldo e no "quanto posso gastar".
- Importação: conta CSV (4 itens, pagamento de fatura desmarcado), cartão CSV (estorno desmarcado, compras no cartão), OFX (2 itens). Reimportar o mesmo arquivo → 0 selecionados. Persiste após recarregar.
- Nuvem, com um Supabase simulado: envio do link, primeiro envio, envio automático após mudança, baixar mudança feita em outro aparelho, conflito com escolha, sair mantendo os dados locais. Sem configuração, a seção fica oculta.
## NÃO verificado
- Supabase real (depende do projeto do dono), e-mail de login real, Android/iPhone reais, compartilhar arquivo no celular, `storage.persist()` concedido de fato (o Chromium de teste negou, que é o comportamento esperado fora de um app instalado).
- Arquivos reais do Nubank: o formato foi implementado pelo padrão conhecido (conta: `Data,Valor,Identificador,Descrição`; cartão: `date,title,amount`). Confirmar com um arquivo de verdade.
