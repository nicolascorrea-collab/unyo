# Unyo · Estudo dos sete assistentes e guia da prévia

No Início, toque em **Todas** ou use **Equipe** na barra inferior. O cartão abre uma área completa. O seletor no topo troca a área, as abas mudam a ferramenta e o botão de conversa abre o histórico do agente. Os personagens do Início continuam como atalhos para os chats. Os exemplos são ilustrativos. Use dados fictícios.

## Acesso às novas ferramentas

As sete áreas têm 31 abas. Na tela inicial, abra **Meu resumo → Balanço da semana** para chegar ao painel do Juno. Toda conversa também tem um atalho para a ferramenta do agente. Os endereços abaixo são relativos à raiz do servidor da prévia.

| Agente | Aba e rota | Experimente |
|---|---|---|
| Juno | Balanço · `/app/#juno/3` | Compare a semana com a anterior e abra as outras áreas pelos indicadores. |
| Vivi | Treinos · `/app/#saude/4` | Defina uma meta em minutos, planeje três caminhadas e marque uma sessão como feita. |
| Nico | Cartões · `/app/#financas/4` | Cadastre um apelido fictício, fechamento e vencimento. Divida uma compra entre faturas. |
| Lume | Projetos · `/app/#produtividade/3` | Crie um projeto, adicione etapas e acompanhe o tempo que falta. |
| Pipa | Praticar · `/app/#estudos/4` | Responda as três questões de exemplo ou monte um simulado. |
| Sol | Acertos · `/app/#lazer/3` | Informe quem pagou o almoço e registre um acerto parcial entre amigos. |
| Zuri | Caixa · `/app/#negocios/3` | Confirme o recebimento de uma venda ganha e lance uma saída da empresa. |

## Critério de pesquisa

Comparei as páginas dos produtos, suas descrições na App Store brasileira e casos de uso. As páginas descrevem o que os fornecedores anunciam. Não testei assinaturas, precisão clínica nem qualidade dos algoritmos de terceiros. Onde dois apps têm nomes parecidos, usei o produto com equipe de assessores no WhatsApp e consultei também o homônimo.

| Área | O que observei nas referências | Decisão para a Unyo |
|---|---|---|
| Juno | [Meu Assessor](https://meuassessor.com/) reúne especialistas em uma conversa. [Motion](https://www.usemotion.com/) combina prioridades e calendário. | Reunir pendências reais e mostrar uma proposta de agenda antes de escrever horários. |
| Nico | [Meu Assessor na App Store](https://apps.apple.com/br/app/id6812844868) destaca saldo projetado, contas e pendências. [Meu Assessor IA](https://apps.apple.com/br/app/id6758778835) aceita lançamentos por texto. [Pierre](https://www.pierre.com.br/) e [sua ficha](https://apps.apple.com/br/app/id6749781755) descrevem categorias e padrões. [YNAB](https://www.ynab.com/features) acompanha metas. | Fazer a categoria abrir o seu extrato, separar pagamento de previsão e comparar com limites mensais. |
| Vivi | [Saúde da Apple](https://www.apple.com/br/health/) mostra séries temporais. [Daylio](https://daylio.net/) usa humor e atividades em poucos toques. | Registrar sem obrigar a preencher todas as métricas. Exibir médias só de dias registrados. |
| Lume | [Todoist](https://www.todoist.com/pt-BR/features) organiza prioridades e datas. [Forest](https://www.forestapp.cc/) usa sessões de foco. | Escolher uma janela livre, reservar um bloco e medir o tempo registrado. |
| Pipa | [Zotero](https://www.zotero.org/) organiza fontes. [Anki](https://apps.ankiweb.net/) ajusta revisões. [Google Acadêmico](https://scholar.google.com/intl/pt-BR/scholar/about.html) busca literatura acadêmica. | Reunir busca, leitura e revisão. Consultar metadados da [API do Crossref](https://api.crossref.org/works) e permitir pesquisa externa na [SciELO](https://www.scielo.br/). |
| Sol | [Wanderlog](https://wanderlog.com/) organiza roteiros. [Splitwise](https://www.splitwise.com/) divide despesas. | Vincular as paradas à rotina e prever apenas a parte do usuário quando ele pedir. |
| Zuri | [Pipedrive](https://www.pipedrive.com/pt/features) combina funil, contatos e análise de vendas. | Transformar o próximo contato em tarefa e medir conversões sem misturar a receita empresarial ao saldo pessoal. |

## O que testar em cada área

### Juno · Meu plano

- **Hoje** reúne tarefas, hábitos, contas, revisões, consultas, vendas e alertas de orçamento, conforme houver registros. Toque nos recados para abrir o respectivo assistente.
- **Distribuir tarefas** considera pendências até hoje sem horário. Primeiro ordena por prioridade e data. Procura espaço entre 8h e 20h, em passos de 15 minutos, durante sete dias. Considera duração, assume 30 minutos na ausência dela e não ocupa uma janela sugerida duas vezes. Desmarque o que preferir antes de aplicar.
- **Semana** combina vencimentos e compromissos. **Planos** inicia fluxos entre assistentes.
- **Balanço** considera semanas de segunda a domingo. Soma tarefas por data da agenda, hábitos por dia e períodos de foco concluídos. Compara despesas registradas com a semana anterior. A semana atual pode estar incompleta. O relatório também mostra minutos de treino, acertos em questões de simulados, gastos reais do grupo e caixa da empresa. Os valores em grupo e empresariais são independentes dos pessoais.

### Nico · Finanças

- Abra uma categoria pela fatia ou legenda do gráfico de pizza. O gráfico usa as saídas lançadas para o mês escolhido. A aba **Extrato** filtra por descrição ou categoria. O valor de uma transação é armazenado em centavos.
- Experimente “Gastei 28,50 no almoço”, “Quanto gastei com alimentação?” e “Quero juntar R$ 1.200 em 4 meses”. No plano de economia o Nico calcula a divisão e o Lume cria tarefas após revisão. Marcar a tarefa não movimenta dinheiro.
- Em **Contas**, cadastre uma conta mensal no dia 31. Fevereiro usa o último dia e março volta ao dia 31. Uma compra parcelada gera previsões. A divisão distribui centavos residuais no início. Só confirme pagamentos realizados. A previsão de fechamento subtrai do saldo acumulado até o fim do mês as contas em aberto daquele mês. Confira também meses anteriores se houver atrasos.
- Em **Limites**, toque em uma categoria para definir o limite mensal. O painel indica uso acima de 80%, fechamento negativo e possíveis cobranças de assinatura iguais. Esses alertas dependem da qualidade dos seus lançamentos.

- A aba **Cartões** usa só apelido, limite, fechamento e vencimento. Não informe número, código ou senha. Compras no dia do fechamento entram no ciclo atual. O vencimento cai no mês seguinte ao fechamento quando seu dia for igual ou anterior ao do fechamento. Dias inexistentes são ajustados para o último dia do mês. Confira as datas com o emissor.
- As parcelas consomem o limite e entram em Contas. Registrar a fatura integral cria uma despesa por parcela com categoria e data de pagamento. Abrir a despesa permite desfazer somente aquele lançamento. É possível remover as parcelas pendentes de uma compra. Editar as datas do cartão afeta compras futuras. Não há pagamentos bancários, juros nem crédito rotativo.

### Vivi · Saúde

- Selecione um humor e complete sono, água e movimento se quiser. Consulte **Diário** para editar ou apagar. **Evolução** mostra sete dias. Um traço representa ausência de dados.
- Em **Consultas**, informe a data, o horário e opcionalmente o custo. O Lume confere conflitos e o Nico recebe uma previsão. O registro da consulta não confirma nada com uma clínica.
- Orientações no chat usam regras limitadas. Não há diagnóstico, triagem confiável, prescrição ou contato com serviços de emergência. Não espere pelo app em uma emergência. Referências de segurança para o exemplo do braço são o [NHS](https://www.nhs.uk/conditions/broken-arm-or-wrist/) e o [SAMU 192](https://www.gov.br/saude/pt-br/composicao/saes/samu-192) no Brasil.

- **Treinos** permite selecionar meta semanal e organizar uma série com o Lume. O painel soma as durações planejadas das sessões marcadas como concluídas. O movimento do diário permanece independente. A meta é pessoal, sem recomendação clínica.

### Lume · Produtividade

- **Agenda** mostra uma semana navegável e o próximo bloco disponível. Escolha uma tarefa para alterar duração e prioridade. **Prioridades** reúne atrasos e próximos dias.
- **Foco** usa o relógio, permite pausa e retoma a contagem após reabrir a página. Registre a sessão concluída. Não há alarme de sistema.

- **Projetos** organiza etapas por prazo. Uma etapa ou treino pode ser único ou se repetir diariamente, semanalmente ou a cada duas semanas, por até 26 ocorrências. Horários em conflito bloqueiam toda a inclusão. Uma etapa não pode ultrapassar a entrega. Cada ocorrência pode ser editada separadamente. A exclusão do projeto permite manter suas tarefas.

### Pipa · Estudos

Regras, dados e decisões em [ESTUDOS.md](ESTUDOS.md).

1. **Hoje** mostra uma coisa só para fazer, com o motivo. Troque entre 10, 25 e 50 minutos e veja a sugestão mudar.
2. **Materiais**: crie cartões e questões de foto, PDF, texto ou tema. Nada entra sem você escolher. Em Perguntar ao material, a resposta usa só o arquivo e mostra a página.
3. **Cartões**: toque para virar e diga como foi. Errado volta na mesma sessão. Desfazer volta um cartão. Dá para trazer do Anki ou do Quizlet e levar tudo em arquivo.
4. **Provas**: diga o dia e o que cai. Atrase dois dias e use Refazer o plano.
5. **Praticar**: simulado novo, com seus cartões ou com as questões guardadas. Feche no meio e continue depois. Redação dá estimativa por competência.
6. **Matérias**: notas com peso, faltas e horários. **Evolução**: tempo, memória, acertos e caderno de erros.
7. Na conversa, diga “estudei 40 min de história” ou “tenho prova de química dia 20”.

Arquivos e índices ficam no IndexedDB, separados por perfil neste navegador. Limpar os dados do site, remover o PWA ou perder o aparelho pode apagar os materiais. Não use a biblioteca como única cópia. Cartões, texto selecionado salvo em cartão e fontes guardadas seguem o perfil. Ao usar uma conta são enviados ao servidor de testes.

### Sol · Lazer

- Comece por uma das sugestões ou monte o roteiro do zero. Adicione horários e custos por parada. A divisão considera todos, inclusive você. Sobras de centavos vão para os primeiros participantes em cada parada.
- Se desejar, marque a previsão da sua parte. O Lume verifica a agenda, o Nico guarda a previsão e o Juno mostra um alerta se o roteiro ultrapassar o orçamento. Confira horários e preços em fontes locais antes de sair.

- **Acertos** registra despesas efetivas por pagador, separadas das estimativas das paradas. O Sol calcula saldos e sugere quem paga a quem. Registre somente transferências já feitas, totais ou parciais. O histórico permite desfazer o registro. Essas operações não geram movimentações no Nico.

### Zuri · Negócios

- Cadastre uma oportunidade com etapa, valor e data de retorno. Atualizar o estágio ajusta o acompanhamento na rotina. Ganhar ou perder encerra a tarefa. A conversão usa vendas ganhas divididas pelo total encerrado.
- Calcule o ponto de equilíbrio com custo fixo mensal, preço unitário e custo variável unitário. Não há venda automática nem envio de mensagens ao cliente. Premium está em demonstração.

- **Caixa** separa oportunidades de vendas efetivamente recebidas. Registre vendas do funil em **Vendas a receber** para evitar duplicidade. Ao excluir um recebimento vinculado, a venda volta para a lista. Entradas e saídas avulsas têm categorias próprias. O resultado do período reflete o fluxo de caixa e não representa lucro contábil.

## Limites e oportunidades futuras

- **Juno** poderia distribuir planos por disponibilidade de outras pessoas. Isso requer permissões, agenda conectada e prevenção de conflitos entre contas.
- **Nico** poderia importar extratos e reconciliar automaticamente faturas, metas e patrimônio. Open Finance, acesso bancário e compra automática não estão conectados.
- **Vivi** poderia importar métricas autorizadas e preparar relatórios para consulta. Exige revisão clínica, privacidade e proteção adequada dos dados sensíveis.
- **Lume** poderia tratar recorrências avançadas e sincronizar calendários e notificações.
- **Pipa** poderia oferecer OCR, bibliotecas sincronizadas, leitura anotada, citações em ABNT e respostas com trechos verificáveis.
- **Sol** poderia integrar mapas, clima, horários reais e acertos de despesas entre participantes.
- **Zuri** poderia ter contas a pagar, equipe, propostas, histórico de relacionamento e permissões por função.

A prévia usa regras e cálculos específicos, sem modelo generativo. As áreas compartilham dados do mesmo perfil. A pesquisa externa exige internet. Dados de conta são armazenados em servidor de teste temporário. Não utilize material confidencial ou dados de saúde reais.

## Continuidade visual e interação

Consulte [o design system](DESIGN_SYSTEM.md) antes de criar novos controles ou animações. Rode também `design_test.py` ao alterar gestos, calendários e painéis.

A tela deve nascer do controle que a pessoa acionou. Ao voltar, recupere o ponto de origem e a posição de leitura. Mantenha texto e botões legíveis durante o movimento.

- No PWA, use `modal()`, `Back`, `Desk.open()` e a navegação dos grupos. Os efeitos de entrada, volta, expansão e seleção ficam em `public/app/continuity.js`. Use `Continuity.dismiss()` para fechar por ação da pessoa.
- Abra opções secundárias no próprio formulário, com `details` e `summary`. Mantenha campos essenciais acessíveis, preserve o rascunho e mostre o progresso de operações assíncronas. Sugestões de IA devem ser opcionais e editáveis antes de salvar.
- Use ícones de seção diretamente na superfície. Evite um quadrado branco atrás de cada símbolo e cartões empilhados dentro de cartões.
- Edite widgets na própria grade, com toque prolongado e atalho visível. Ofereça botões para reordenar sem arrastar e separe as preferências pessoais dos dados compartilhados.
- Respeite a preferência de movimento reduzido da pessoa e do sistema. Verifique navegação, teclado e retorno em 320 e 390 px, nos dois temas. Os testes de referência são `continuity_test.py`, `navigation_test.py`, `widgets_test.py` e `groups_test.py`.
