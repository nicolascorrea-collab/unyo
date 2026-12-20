# Unyo

PWA de teste em português. Python 3.11+ com SQLite e scrypt. Execute `python server.py` na raiz e abra http://localhost:3000/app/. Em outro dispositivo use HTTPS. O cookie de sessão exige contexto seguro. A prévia também serve os materiais em /unyo/instagram/.

## Dados e contas

O modo visitante usa o navegador. Uma conta começa sem importar os dados de visitante. O servidor salva o estado por usuário no diretório privado fora da raiz web. Não use dados reais nesta prévia. Não há validação do endereço de e-mail, login social ou envio de e-mail. Guarde o código de recuperação fornecido na criação da conta. A recuperação troca o código e invalida as sessões. O banco armazena dados do aplicativo em claro. Não use para produção sem revisão de segurança, privacidade, LGPD, backups e infraestrutura permanente.

A sessão dura sete dias. Aguarde “Salvo na conta” antes de sair. Reabra para carregar mudanças de outro dispositivo. Escritas concorrentes desatualizadas são recusadas. As alterações da conta ainda não sincronizadas ficam em memória. Use o modo visitante para testar offline.

## Módulos

O Juno coordena regras locais e o resumo. A Vivi organiza consultas e hábitos, sem diagnóstico ou reserva externa. O Nico separa previsões de pagamentos e agrupa gastos por categoria. As contas fixas são calculadas pelo dia original de vencimento a cada mês. O Lume organiza tarefas, a Pipa planeja revisões, o Sol divide orçamentos e a Zuri calcula o ponto de equilíbrio. Recursos de plano e voz são demonstrativos. Sem IA externa, notificações push ou cobrança.

## Testes

Instale Playwright para Python e Chromium em /usr/bin/chromium. Inicie uma instância separada com `PORT=3010 UNYO_PRIVATE=/tmp/unyo-test python server.py`. Em outro terminal execute `python smoke.py`. O teste cria contas fictícias. Não aponte para o banco de uso normal.
