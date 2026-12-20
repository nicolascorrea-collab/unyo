# Unyo

PWA de teste em português. Python 3.11+ com SQLite e scrypt. Execute `python server.py` na raiz e abra http://localhost:3000/app/. Em outro dispositivo use HTTPS. O cookie de sessão exige contexto seguro. A prévia também serve os materiais em /unyo/instagram/.

## Dados e contas

O modo visitante usa o navegador. Uma conta começa sem importar os dados de visitante. O servidor salva o estado por usuário no diretório privado fora da raiz web. Não use dados reais nesta prévia. Não há validação do endereço de e-mail, login social ou envio de e-mail. Guarde o código de recuperação fornecido na criação da conta. A recuperação troca o código e invalida as sessões. O banco armazena dados do aplicativo em claro. Não use para produção sem revisão de segurança, privacidade, LGPD, backups e infraestrutura permanente.

A sessão dura sete dias. Aguarde “Salvo na conta” antes de sair. Reabra para carregar mudanças de outro dispositivo. Escritas concorrentes desatualizadas são recusadas. As alterações da conta ainda não sincronizadas ficam em memória. Use o modo visitante para testar offline.

## Módulos

O Juno coordena regras locais e o resumo. A Vivi organiza consultas e hábitos, sem diagnóstico ou reserva externa. O Nico separa previsões de pagamentos e agrupa gastos por categoria. As contas fixas são calculadas pelo dia original de vencimento a cada mês. O Lume organiza tarefas, a Pipa planeja revisões, o Sol divide orçamentos e a Zuri calcula o ponto de equilíbrio. Recursos de plano e voz são demonstrativos. Sem IA externa, notificações push ou cobrança.

## Testes

Instale Playwright para Python e Chromium em /usr/bin/chromium. Inicie uma instância separada com `PORT=3010 UNYO_PRIVATE=/tmp/unyo-test python server.py`. Em outro terminal execute `python smoke.py`. O teste cria contas fictícias. Não aponte para o banco de uso normal.

## Áreas individuais

Consulte [o estudo de referências e o guia das sete áreas](AGENTES.md). Os módulos ficam em `public/app/areas/`. Abra `/app/#equipe` para entrar pelo catálogo ou use os atalhos `#financas`, `#saude`, `#estudos`, `#produtividade`, `#negocios`, `#lazer` e `#juno`. Os arquivos de estudo são locais. O texto digital é extraído com [PDF.js 5.4.624](https://www.npmjs.com/package/pdfjs-dist/v/5.4.624), sob [Apache 2.0](public/app/vendor/pdfjs/LICENSE). A biblioteca não envia anexos ao Crossref.

Para verificar as 31 abas, os fluxos entre agentes e a interface em diferentes larguras, execute `python area_test.py` e `python tool_test.py` com o servidor de testes na porta 3010. Para checar o layout móvel use `UNYO_TEST_URL=http://localhost:3010/app/ python mobile_test.py`. Não inclua os arquivos de uso pessoal ou as bases de testes nos commits.
