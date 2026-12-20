# Unyo · Estudo dos sete assistentes e guia da prévia

No Início, toque em **Todas** ou use **Equipe** na barra inferior. O cartão abre uma área completa. O seletor no topo troca a área, as abas mudam a ferramenta e o botão de conversa abre o histórico do agente. Os personagens do Início continuam como atalhos para os chats. Os exemplos são ilustrativos. Use dados fictícios.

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

### Nico · Finanças

- Abra uma categoria pela fatia ou legenda do gráfico de pizza. O gráfico usa as saídas lançadas para o mês escolhido. A aba **Extrato** filtra por descrição ou categoria. O valor de uma transação é armazenado em centavos.
- Experimente “Gastei 28,50 no almoço”, “Quanto gastei com alimentação?” e “Quero juntar R$ 1.200 em 4 meses”. No plano de economia o Nico calcula a divisão e o Lume cria tarefas após revisão. Marcar a tarefa não movimenta dinheiro.
- Em **Contas**, cadastre uma conta mensal no dia 31. Fevereiro usa o último dia e março volta ao dia 31. Uma compra parcelada gera previsões. A divisão distribui centavos residuais no início. Só confirme pagamentos realizados. A previsão de fechamento subtrai do saldo acumulado até o fim do mês as contas em aberto daquele mês. Confira também meses anteriores se houver atrasos.
- Em **Orçamento**, toque em uma categoria para definir o limite mensal. O painel indica uso acima de 80%, fechamento negativo e possíveis cobranças de assinatura iguais. Esses alertas dependem da qualidade dos seus lançamentos.

### Vivi · Saúde

- Selecione um humor e complete sono, água e movimento se quiser. Consulte **Diário** para editar ou apagar. **Evolução** mostra sete dias. Um traço representa ausência de dados.
- Em **Consultas**, informe a data, o horário e opcionalmente o custo. O Lume confere conflitos e o Nico recebe uma previsão. O registro da consulta não confirma nada com uma clínica.
- Orientações no chat usam regras limitadas. Não há diagnóstico, triagem confiável, prescrição ou contato com serviços de emergência. Não espere pelo app em uma emergência. Referências de segurança para o exemplo do braço são o [NHS](https://www.nhs.uk/conditions/broken-arm-or-wrist/) e o [SAMU 192](https://www.gov.br/saude/pt-br/composicao/saes/samu-192) no Brasil.

### Lume · Produtividade

- **Agenda** mostra uma semana navegável e o próximo bloco disponível. Escolha uma tarefa para alterar duração e prioridade. **Prioridades** reúne atrasos e próximos dias.
- **Foco** usa o relógio, permite pausa e retoma a contagem após reabrir a página. Registre a sessão concluída. Não há alarme de sistema.

### Pipa · Estudos

1. Abra **Biblioteca → Meus arquivos** e guarde um PDF, TXT, MD, DOCX, PPTX, JPG ou PNG de até 12 MB. A busca usa nome e, quando possível, texto das primeiras 100 páginas de um PDF digital ou 400 mil caracteres, o que vier primeiro. TXT e MD têm o mesmo limite de caracteres. Não há OCR. Selecione um trecho e toque em criar cartão para usar a seleção como resposta. Confira a transcrição.
2. Em **Pesquisar**, informe um tema. A consulta explícita envia o tema ao Crossref. O app mostra metadados, DOI e links. Confira autoria, data, metodologia e eventuais correções no texto original. Guardar a fonte não baixa o artigo nem garante acesso ao texto completo. Alternativas externas são Google Acadêmico e SciELO.
3. Em **Cartões**, tente responder antes de revelar a resposta. Um erro retorna amanhã, difícil recua um nível e acerto avança. Escala própria de 1, 3, 7, 14, 30 e 60 dias.
4. Em **Provas**, a data gera uma prévia de revisões a 7, 3 e 1 dia da prova, omitindo datas passadas. Reserve tempo com Lume.

Arquivos e índices ficam no IndexedDB, separados por perfil neste navegador. Limpar os dados do site, remover o PWA ou perder o aparelho pode apagar os materiais. Não use a biblioteca como única cópia. Cartões, texto selecionado salvo em cartão e fontes guardadas seguem o perfil. Ao usar uma conta são enviados ao servidor de testes.

### Sol · Lazer

- Comece por uma das sugestões ou monte o roteiro do zero. Adicione horários e custos por parada. A divisão considera todos, inclusive você. Sobras de centavos vão para os primeiros participantes em cada parada.
- Se desejar, marque a previsão da sua parte. O Lume verifica a agenda, o Nico guarda a previsão e o Juno mostra um alerta se o roteiro ultrapassar o orçamento. Confira horários e preços em fontes locais antes de sair.

### Zuri · Negócios

- Cadastre uma oportunidade com etapa, valor e data de retorno. Atualizar o estágio ajusta o acompanhamento na rotina. Ganhar ou perder encerra a tarefa. A conversão usa vendas ganhas divididas pelo total encerrado.
- Calcule o ponto de equilíbrio com custo fixo mensal, preço unitário e custo variável unitário. Não há venda automática nem envio de mensagens ao cliente. Premium está em demonstração.

## Limites e oportunidades futuras

- **Juno** poderia distribuir planos por disponibilidade de outras pessoas. Isso requer permissões, agenda conectada e prevenção de conflitos entre contas.
- **Nico** poderia reconciliar extratos, faturas, cartões, metas e patrimônio. Open Finance, acesso bancário e compra automática não estão conectados.
- **Vivi** poderia importar métricas autorizadas e preparar relatórios para consulta. Exige revisão clínica, privacidade e proteção adequada dos dados sensíveis.
- **Lume** poderia tratar recorrências avançadas e sincronizar calendários e notificações.
- **Pipa** poderia oferecer OCR, bibliotecas sincronizadas, leitura anotada, citações em ABNT e respostas com trechos verificáveis.
- **Sol** poderia integrar mapas, clima, horários reais e acertos de despesas entre participantes.
- **Zuri** poderia ter caixa empresarial, equipe, propostas, histórico de relacionamento e permissões por função.

A prévia usa regras e cálculos específicos, sem modelo generativo. As áreas compartilham dados do mesmo perfil. A pesquisa externa exige internet. Dados de conta são armazenados em servidor de teste temporário. Não utilize material confidencial ou dados de saúde reais.
