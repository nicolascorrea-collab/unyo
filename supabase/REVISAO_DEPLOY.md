# Entrega do beta para o responsável pelo Supabase

**Aplicado em 21/12/2026 (Claude):** as duas migrações e as funções `lembretes` (v4) e `assistente` (v7). O agendador seguiu respondendo 200 depois da troca.

A publicação do GitHub Pages entrega o app e o site. Para ativar as funções que dependem do servidor, aplique no projeto do beta, nesta ordem, os arquivos abaixo. Os scripts não substituem as tabelas de estados, convites ou assinaturas do push.

1. Aplique `migrations/202612210001_unyo_beta.sql`. Ativa os formulários de interesse pessoal e empresarial na página inicial e de sugestões no perfil. As tabelas `unyo_waitlist` e `unyo_suggestions` são privadas. O envio de um pedido de convite não cadastra nem aprova o usuário. O fluxo de aprovação continua pelo sistema de convites da equipe. Monitore abuso dos formulários públicos e limite o tráfego na camada de entrada antes de abrir a divulgação.
2. Aplique `migrations/202612210002_alertas_financeiros.sql` após conferir `states(user_id uuid,payload jsonb)`, `members(user_id uuid)` e o acesso de serviço existente a `push_subs_of`.
3. Atualize as funções `lembretes` e `assistente`, preservando segredos e a autenticação do agendador. O agendador existente roda a cada cinco minutos. O Nico faz uma varredura das 9h às 9h59 de São Paulo, em lotes de até 100 contas por chamada. Envia um resumo por conta e aparelho com as pendências que venceram ontem, vencem hoje ou em três dias. A tela bloqueada não mostra nomes de compras nem valores. A caixa do app também lista pendências mais antigas.
4. Teste com um membro do beta as confirmações de alteração de e-mail, a troca de senha, o convite, a sugestão, o envio de arquivos e o push. As URLs de retorno do Supabase Auth e a lista de origens permitidas das funções devem incluir a origem de teste se for usada com conta. A origem do Pages já está nas funções. A resposta local de acolhimento funciona mesmo offline, independente da função de IA.

## Validação local

Com `public/` servido em `localhost:3010`, Chromium e Playwright para Python, rode `python revisao_test.py` e `python abertura_test.py`. Usam contas simuladas. Para os testes do banco, instale `@electric-sql/pglite` em um diretório temporário, copie `tests/beta_sql.mjs` para lá e rode o módulo com Node a partir da raiz deste repositório. As tabelas são criadas em memória.
