# Pendências da Unyo

Lista compartilhada entre o Claude e o ChatGPT (Codex), que trabalham juntos no projeto. Quem pegar um item marca `[x]` e cita o commit. O nome final da marca é **Unyo** (`unyo.`). O manual em `referencias/` ainda usa "junto.": troque o nome e mantenha o resto.

## Como o projeto roda agora

- Site e app estáticos no **GitHub Pages**: `https://nicolascorrea-collab.github.io/unyo/` (site) e `/unyo/app/` (app). Cada push na `main` publica sozinho (`.github/workflows/pages.yml`).
- Contas e dados no **Supabase** (projeto `unyo`, São Paulo). Login em `public/app/accounts.js`, chaves públicas em `public/app/config.js`. O `server.py` só serve arquivos localmente; as rotas `/app/api/*` não são mais usadas.
- Beta fechado por convite (`public.invites`, `public.members`, função `redeem_invite`). Sem convite ninguém grava dados.
- Ao mudar arquivos do app, suba a versão do cache em `public/app/sw.js` (`junto-app-NN`), senão o celular continua com a versão antiga.

## Para o ChatGPT (Codex): movimento e animação

- [x] **Abertura do app.** Animação em código baseada na referência de 6,4 s (`f57532d`). Toca com a trilha original uma vez por sessão da janela do app. Retomar, voltar e recarregar não repetem a abertura. O Perfil permite rever. Juno se encaixa na marca do cabeçalho enquanto a Home aparece, sem nome ou bordão. Um toque pula e para o som. Onde o navegador bloquear o áudio, a animação segue em silêncio, sem botão. Movimento reduzido mantém Juno estático e transição por opacidade. (`4efc4ef`)
- [x] **Site.** O site original do ChatGPT (`index.html`, `site.css`, `site.js`) voltou para `public/`, com o nome Unyo e os caminhos do repositório. Os movimentos são os originais.
- [ ] **Arquivos do site que faltam no repositório.** `junto-leve.mp4` (filme do topo, hoje usa `unyo/Equipe.mp4`), `business-mobile.mp4` (filme "Ver o conceito", hoje o botão leva aos planos), `capa-completo.jpg` e `capa-empresa.jpg`. Subir com a marca Unyo e religar em `public/site.js`.
- [x] **Logos Unyo em vetor.** `public/marca/vetores/junto-positivo.svg` e `junto-negativo.svg` ainda dizem "junto". O site usa `app/logo.svg` (positivo, e invertido por CSS no Business). (`f57532d`)
- [ ] **Agentes sem repetição.** Em qualquer peça (site, app, vídeos), cada agente aparece no máximo uma vez. Só no Business, onde cada pessoa tem uma família, eles podem se repetir.

- [x] **Movimentos das partes novas do app** (o Claude fez a parte funcional; os movimentos são do ChatGPT, seguindo o manual: um gesto por vez, 120 ms para piscar, 300 ms para revelar, só opacidade com movimento reduzido): (`f57532d`)
  - Conversa com IA (`aiReply` em `app.js`): enquanto espera, hoje há três pontinhos. Trocar por o rosto do agente "pensando" (olhar desloca e volta). Cada fala da equipe entra uma depois da outra (`.history .bubble.reply`).
  - Quadro do plano da IA (`.aiplan`): os rostos dos responsáveis entram um a um; ao tocar em "Adicionar plano", os itens "voam" para a rotina ou os rostos pulam.
  - Voz (`.compose .mic.on` e `Voice.say`): microfone ouvindo (pulso suave) e o agente balançando enquanto a resposta é lida em voz alta (como `.stage.speaking`).
  - Checkout (`checkout.js`): bolinha do "Pagar" (`button.busy`), espera do Pix (`.pixwait .spin`) e a tela "Pagamento aprovado" (`.approved`, hoje só confete).
  - Memória da equipe (`.memlist`): lembrança nova entrando e a apagada saindo.
  - Aviso "Atualizado com o outro aparelho" (toast da sincronização).

## Para o Claude: infraestrutura, contas e dados

- [ ] Backups: o usuário precisa criar os segredos `SUPABASE_DB_URL` e `BACKUP_PASSPHRASE` no repositório privado `unyo-backup` (ver README).
- [ ] E-mails com a cara da Unyo: precisa de domínio + SMTP próprio (Resend). Modelos prontos em `supabase/emails/`.
- [x] IA nos agentes: função `assistente` no Supabase (`supabase/functions/assistente/`) chama o Gemini (modelo `gemini-flash-lite-latest`, ou `GEMINI_MODEL`). Só membros, 40 pedidos por pessoa por dia (`public.use_ai`). No app, entra quando as regras locais não reconhecem o pedido. Falta o usuário guardar o segredo `GEMINI_API_KEY`.
- [ ] IA com contexto: hoje a IA não lê tarefas, gastos nem hábitos (decisão de privacidade no plano grátis do Gemini). Avaliar o plano pago antes de mandar dados da pessoa.
- [x] Planos e checkout de teste (`public/app/checkout.js`): Unyo grátis, Premium R$ 19,90 e Business R$ 39,90 por pessoa, preços provisórios. Dados pessoais e de cartão são só validados no aparelho, nunca salvos nem enviados; só o plano fica na conta. Cartão aprova em 2 a 4 s; Pix de teste confirma entre 2 e 3 min. Falta definir preços reais e o que cada plano bloqueia.
- [x] Sincronização automática entre aparelhos (ao voltar ao app e a cada minuto).
- [x] Memória da equipe (Meu perfil): lembranças da pessoa, enviadas à IA só se ela ligar.
- [x] Voz: microfone nas conversas (reconhecimento do navegador) e respostas lidas em voz alta quando a mensagem veio por voz.
- [x] Ajustar `smoke.py`, `area_test.py` e `tool_test.py` para o login pelo Supabase. `smoke.py` agora simula o Supabase (cadastro com convite, salvar, contas separadas, entrar de novo, conflito). Todos passam com `CHROMIUM` opcional.

- [x] **Lembretes por notificação.** Função `lembretes` (Web Push, chaves VAPID geradas e guardadas no banco), agendador `unyo-lembretes` a cada 5 min (`pg_cron` + `pg_net`) e o botão Meu perfil → Lembretes. Avisa tarefas de hoje com horário. No iPhone só com o app instalado na tela de início (iOS 16.4+).

## Depois do beta

- Notificações push e widgets nativos (exigem app nativo: Capacitor + conta Apple de US$ 99/ano).
- Sincronização em tempo real, arquivos na nuvem, voz em tempo real, Business com equipes conectadas, integrações (bancos, calendários, saúde).

## Novos lugares para animação (dezembro, Claude)

Implementados em `f57532d`, com ajustes em `4efc4ef`.
- Barras de progresso das metas (`.gbar i` em goals.js): encher com um "respingo" ao somar e uma comemoração leve quando chega a 100%.
- Barra de água (`.waterbar`) e de sono (`.sleepbar`) na página da Vivi.
- Plano em etapas no chat (`.flowchips`): a entrada de cada assistente na sua vez.
- Central de notificações (inbox.js) e tela de perfil: entrada dos cartões.
- Tour de cada assistente (setup.js, `.tour`).

## Para o ChatGPT fazer: Revisão da semana com o Juno

O Claude tirou a versão dele. A ideia é o ChatGPT construir do jeito dele, no visual do app.

**Quando aparece:** no domingo e na segunda, enquanto a pessoa não fez a revisão da semana que vai começar. Também fica disponível a qualquer hora pelo perfil. No domingo, planeja a semana seguinte; nos outros dias, a semana atual. A semana revisada são os 7 dias antes dela.

**O que mostra (números da semana revisada):**
- Tarefas feitas de quantas tinham data na semana (`state.tasks`, campo `done`).
- Hábitos: porcentagem dos dias marcados (`dueOn(h, dia)` diz se o hábito vale no dia; `h.days` guarda os dias feitos).
- Gastos da semana (`state.money` com `amount < 0`) e a diferença em % para a semana anterior.
- Se houve prioridades na semana passada: quantas das 3 foram feitas.
- Uma frase curta do Juno, sem cobrança, conforme os números (ex.: semana forte, semana pesada, hábitos para trás).

**O que a pessoa faz:**
- Tarefas atrasadas (abertas com data antes de hoje): passar todas para o primeiro dia da semana, espalhar uma por dia ou deixar como estão.
- Escolher até 3 prioridades da semana (vêm preenchidas com as tarefas mais importantes da semana, se houver).
- Botão "Fechar a semana": salva `state.weekFocus = {week: segunda-feira da semana, items: [{name, done}]}`, marca `state.reviewed = segunda-feira` e guarda um histórico curto em `state.weekHistory` (últimas 26 semanas).

**Depois de fechar:** o Início mostra um cartão "Prioridades da semana" com as 3 para marcar como feitas. Quando as 3 estiverem feitas, uma comemoração leve.

**Cuidados:** o cartão do convite precisa de espaço (texto em cima, botão inteiro embaixo, nada espremido) e não pode deixar widget sozinho na grade.

## Saúde: próximas rodadas (pesquisa de concorrentes de 02/01/2027)

Feito em 02/01/2027: adiar dose, pessoas de quem cuido, treino guiado com evolução de carga, código de barras, medidas próprias, rodízio da injeção, link temporário para o médico e gestação. Detalhes em `SOL_VIVI.md`. Falta, e exige app nativo: Apple Health, Health Connect e relógio. Por decisão, o app não confere interação entre remédios, não calcula dose, não mostra janela fértil, não monta jejum e não dá nota única de saúde.

## Estudos: próximas rodadas (pesquisa de concorrentes de 02/01/2027)

Feito em 02/01/2027: memória FSRS-6, plano de prova que se refaz, caderno de erros com motivo, sessão de estudo com perguntas no fim, criação por foto, PDF e texto, dúvida por pista, explicação de cabeça, simulado, redação, notas, faltas, grade por foto e conversa. Detalhes em `ESTUDOS.md`.

- Conferir com um advogado o alcance do ECA Digital (Lei 15.211/2025) antes de abrir ao público: estudantes menores de idade são público provável.
- Conferir no iPhone: virar cartão, câmera, teclado na redação e sessão de estudo com a tela bloqueada.
- Por decisão: sem banco próprio de questões de prova, sem videoaula, sem vidas ou bloqueio por erro, sem promessa de nota.
- Ideias: gravar aula e transcrever, ajustar os pesos da memória por pessoa, lembrar da véspera da prova.

## Lazer: próximas rodadas (pesquisa de concorrentes de 02/01/2027)

Feito em 02/01/2027: ideias com motivo, previsão do tempo, roteiros com mala e reservas, folgas do ano, conta por igual, partes, valor ou item, moeda estrangeira, Pix pronto, convite com votação sem conta, amigo secreto, listas, memórias, jogos de mesa e IA. Detalhes em `LAZER.md`.

- **Convite por link está escondido.** Falta aplicar `202701020005_convites.sql` no banco e trocar `CONVITES` para `true` em `public/app/config.js`.
- Conferir no iPhone: câmera da conta, teclado nos valores, abrir o convite pelo WhatsApp e foto das memórias.
- Conferir com a IA de verdade: leitura de contas longas, roteiro de cidade pequena e reserva em outro idioma.
- Pedir a um advogado a revisão da tela Meus direitos antes de abrir ao público.
- Próximas ideias: mapa com as paradas, grupo de gastos compartilhado entre contas Unyo e piloto de eventos com os Mapas Culturais dos estados.
