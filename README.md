# Unyo

PWA de teste em português. Python 3.11+ com SQLite e scrypt. Execute `python server.py` na raiz e abra http://localhost:3000/app/. Em outro dispositivo use HTTPS. O cookie de sessão exige contexto seguro. A prévia também serve os materiais em /unyo/instagram/.

## Dados e contas

O app é estático e fica no GitHub Pages (`.github/workflows/pages.yml` publica a pasta `public/` a cada push na `main`). As contas usam a Supabase: login por e-mail e senha, recuperação por link no e-mail e o estado de cada usuário na tabela `public.states`, protegida por RLS para que cada pessoa leia e grave só os próprios dados. A gravação passa pela função `save_state`, que recusa escritas com revisão desatualizada. O endereço do projeto e a chave publicável ficam em `public/app/config.js`.

O modo visitante continua usando só o navegador. Não use dados reais nesta prévia. O `server.py` ainda serve os arquivos localmente, mas as contas passam a depender da Supabase.

## Beta fechado

Só quem tem convite grava dados na conta. Um código vale para uma pessoa. Para criar mais, rode no SQL Editor da Supabase: `select * from public.make_invites(10, 'lote 2');`. Para ver quem usou: `select code, note, used_at, used_by from public.invites order by created_at;`.

Em **Meu perfil** cada pessoa pode exportar os próprios dados (JSON) e excluir a conta, o que apaga tudo na hora. A política de privacidade do beta está em `public/app/privacidade.html` e ainda precisa de revisão jurídica antes do lançamento comercial.

## Backups

O backup roda no repositório **privado** `unyo-backup`, nunca neste, porque artefatos de repositório público podem ser baixados por qualquer conta do GitHub. Todo dia, às 03:17, ele faz um dump das contas e dos dados, criptografado com AES-256, e guarda por 30 dias nos artefatos do GitHub Actions. Precisa, no `unyo-backup`, dos segredos `SUPABASE_DB_URL` (string *Session pooler* do botão Connect) e `BACKUP_PASSPHRASE`. Para restaurar: baixe o artefato, rode `gpg -d unyo-AAAA-MM-DD.dump.gpg > backup.dump` e `pg_restore --no-owner --data-only -d "$SUPABASE_DB_URL" backup.dump`.

## IA nas conversas

A função `supabase/functions/assistente/index.ts` (Edge Function do Supabase) responde com o Gemini quando as regras locais do app não reconhecem o pedido. Ela confere o login, aceita só membros do beta e conta 40 pedidos por pessoa por dia (`public.use_ai`). Cada agente tem instruções próprias no topo do arquivo, seguindo o tom de voz do manual: até 3 frases, ação antes do conselho, sem markdown. A Vivi não faz diagnóstico e indica o SAMU (192) em emergência. O Nico não recomenda investimentos. Nenhum agente pede ou repete senhas, cartões ou documentos.

A chave fica no segredo `GEMINI_API_KEY` do Supabase (Edge Functions → Secrets), nunca no app. O modelo padrão é `gemini-flash-lite-latest`; para trocar, crie o segredo `GEMINI_MODEL`. Para publicar mudanças na função: `supabase functions deploy assistente`.

No plano grátis do Gemini o Google pode usar o conteúdo enviado para melhorar os produtos dele. Por isso a IA recebe só a mensagem e as últimas trocas da conversa, sem tarefas, gastos ou hábitos.

## Módulos

O Juno coordena regras locais e o resumo. A Vivi organiza consultas e hábitos, sem diagnóstico ou reserva externa. O Nico separa previsões de pagamentos e agrupa gastos por categoria. As contas fixas são calculadas pelo dia original de vencimento a cada mês. O Lume organiza tarefas, a Pipa planeja revisões, o Sol divide orçamentos e a Zuri calcula o ponto de equilíbrio. Recursos de plano e voz são demonstrativos. Sem IA externa, notificações push ou cobrança.

## Testes

Instale Playwright para Python e Chromium em /usr/bin/chromium. Inicie uma instância separada com `PORT=3010 UNYO_PRIVATE=/tmp/unyo-test python server.py`. Em outro terminal execute `python smoke.py`. O teste cria contas fictícias. Não aponte para o banco de uso normal.

## Áreas individuais

Consulte [o estudo de referências e o guia das sete áreas](AGENTES.md). Os módulos ficam em `public/app/areas/`. Abra `/app/#equipe` para entrar pelo catálogo ou use os atalhos `#financas`, `#saude`, `#estudos`, `#produtividade`, `#negocios`, `#lazer` e `#juno`. Os arquivos de estudo são locais. O texto digital é extraído com [PDF.js 5.4.624](https://www.npmjs.com/package/pdfjs-dist/v/5.4.624), sob [Apache 2.0](public/app/vendor/pdfjs/LICENSE). A biblioteca não envia anexos ao Crossref.

Para verificar as 31 abas, os fluxos entre agentes e a interface em diferentes larguras, execute `python area_test.py` e `python tool_test.py` com o servidor de testes na porta 3010. Para checar o layout móvel use `UNYO_TEST_URL=http://localhost:3010/app/ python mobile_test.py`. Não inclua os arquivos de uso pessoal ou as bases de testes nos commits.
