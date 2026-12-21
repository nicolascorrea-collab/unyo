# Pendências da Unyo

Lista compartilhada entre o Claude e o ChatGPT (Codex), que trabalham juntos no projeto. Quem pegar um item marca `[x]` e cita o commit. O nome final da marca é **Unyo** (`unyo.`). O manual em `referencias/` ainda usa "junto.": troque o nome e mantenha o resto.

## Como o projeto roda agora

- Site e app estáticos no **GitHub Pages**: `https://nicolascorrea-collab.github.io/unyo/` (site) e `/unyo/app/` (app). Cada push na `main` publica sozinho (`.github/workflows/pages.yml`).
- Contas e dados no **Supabase** (projeto `unyo`, São Paulo). Login em `public/app/accounts.js`, chaves públicas em `public/app/config.js`. O `server.py` só serve arquivos localmente; as rotas `/app/api/*` não são mais usadas.
- Beta fechado por convite (`public.invites`, `public.members`, função `redeem_invite`). Sem convite ninguém grava dados.
- Ao mudar arquivos do app, suba a versão do cache em `public/app/sw.js` (`junto-app-NN`), senão o celular continua com a versão antiga.

## Para o ChatGPT (Codex): movimento e animação

- [x] **Abertura do app.** Animação em código baseada na referência de 6,4 s (`f57532d`). Conforme pedido mais recente, toca a cada abertura com a trilha original. Juno se encaixa na marca do cabeçalho enquanto a Home aparece, sem nome ou bordão. Um toque pula e para o som. Onde o navegador bloquear o áudio, a animação segue em silêncio, sem botão. Movimento reduzido mantém Juno estático e transição por opacidade. (`4efc4ef`)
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

- [ ] Backups: o usuário precisa criar os segredos `SUPABASE_DB_URL` e `BACKUP_PASSPHRASE` no GitHub (ver README).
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
