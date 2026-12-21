# Revisão completa da Unyo — 20/12/2026

Seis revisores passaram por todas as telas do app (Início, perfil, chat, Rotina, Lume, Juno, Finanças, Saúde, Estudos, Lazer, Negócios e o site), no modo claro e escuro, com e sem dados, com e sem conta, em 390 px e no iPhone SE. Cerca de 440 prints. Nenhum erro de console, exceto o de "Criar meta de economia".

Ordem: **Etapa 1** (bugs que mostram coisa errada ou perdem dados) → **Etapa 2** (o que falta e o usuário espera) → **Etapa 3** (melhorias) → **Etapa 4** (grandes blocos). Marque `[x]` e cite o commit.

---
**Situação do beta** — Os itens marcados indicam código entregue no GitHub. Para habilitar lista de espera, sugestões, push financeiro e o novo prompt no servidor, consulte [a entrega do Supabase](supabase/REVISAO_DEPLOY.md). O funcionamento real com conta depende da configuração e da validação no projeto. Os testes locais usam contas simuladas.


## Etapa 1 — Urgente: segurança, dados errados e coisas quebradas

### Segurança
- [x] Mensagens de crise ("quero morrer", "me machucar"): hoje o visitante recebe "entre na sua conta". Resposta local de acolhimento com CVV 188 e SAMU 192 antes de qualquer regra, com e sem conta. Regra de crise no prompt de **todos** os assistentes (hoje só a Vivi). (`f57532d`)

### Dados perdidos ou errados
- [x] Diário da Vivi: sono com minutos (7,25 h) trava o Salvar (`step 0.1`); salvar substitui o dia inteiro (apaga copos de água e horários de sono); grava humor "Regular" sem a pessoa escolher. (`f57532d`)
- [x] Água pelo sino ("+ 1 copo") soma 250 ml fixos, ignora o copo da pessoa e não dá para desfazer. (`f57532d`)
- [x] Tour da Vivi apaga o tamanho do copo. (`f57532d`)
- [x] Chat conta refrigerante e cerveja como água. (`f57532d`)
- [x] Importação de extrato: Inter (descrição vira data), BB ("S A L D O" vira receita), Caixa (coluna D/C ignorada, compras viram receita), Bradesco (colunas Crédito/Débito não lidas), Nubank fatura ("Pagamento recebido" vira receita e o gasto conta duas vezes), aplicações entram como gasto. (`f57532d`)
- [x] Regra de categoria usa as 2 primeiras palavras: corrigir um "PIX ENVIADO …" muda **todos** os Pix. (`f57532d`)
- [x] Contas vencidas de meses anteriores somem da tela. (`f57532d`)
- [x] Campos de dinheiro/peso com `type=number`: "4.500" vira R$ 4,50; "10,5" some sem aviso (tour do Nico, metas, hábitos, tour da Vivi, Sol). (`f57532d`)
- [x] Formulário de lançamento recusa "R$ 10". (`f57532d`)

### Quebrado
- [x] "Criar meta de economia" não faz nada (`decimal is not defined`, nico.js:95). (`f57532d`)
- [x] Botão "Adicionar tarefa" fantasma no chat: aparece depois de "bebi 300 ml" (transforma a resposta em tarefa) e enquanto a IA está digitando. (`f57532d`)
- [x] Com conta, frases sobre saúde, dinheiro, estudo e viagem não chegam à IA (o plano pronto local responde antes). (`f57532d`)
- [x] Rascunho do chat some quando a pessoa manda outra mensagem. (`f57532d`)
- [x] Meta com prazo vencido não pode mais ser editada. (`f57532d`)
- [x] Excluir meta apaga na hora, sem confirmar. (`f57532d`)
- [x] Tarefa às 09:45 recusada por causa de outra às 09:30; tarefa às 23:45 recusada. (`f57532d`)
- [x] Hábitos de outros dias aparecem na lista e contam; dá para marcar hábito no futuro. (`f57532d`)
- [x] Desmarcar tarefa que repete não apaga a próxima criada. (`f57532d`)
- [x] Tour fechado pelo X reabre toda vez. (`f57532d`) Reforço para janelas consecutivas em `4efc4ef`.

### Números e textos errados na tela
- [x] Água "1, L", "2, L"; Gastos do mês cortado ("R$ 2.282,8C", "R$ 15.467,4"); "-R$ 0" (Juno, extrato); "NaN" no gráfico de humor; "6.8 h", "1833.3 ml", "7.25 h", "420.00" com ponto; "1 pessoas", "1 hábitos", "+1 vezes". (`f57532d`)
- [x] Avisos de erro aparecem com ✓ verde (regex do `note()`). (`f57532d`)
- [x] Sino: "Agora · 11:30" às 19h; bolinha vermelha volta depois de "marcar tudo como lido". (`f57532d`)
- [x] "Respostas simuladas" aparece para quem tem IA. (`f57532d`)
- [x] Zuri com Business mostra "Premium ativo"; grade diz "Zuri · Premium" sempre. (`f57532d`)
- [x] Contraste: dias do hábito no escuro, nome pequeno nos cartões da Equipe no escuro, dia escolhido na agenda do Lume, limite estourado sem vermelho. (`f57532d`)
- [x] Layout: `.sim` esmagado no chat, "Ouvir" e "Meu resumo" vazios no iPhone SE, nome/data quebrando no topo compacto, resumo da tarefa ao lado do nome em vez de embaixo. (`f57532d`)
- [x] Textos: "Bem-vindo ao Premium" → "Boas-vindas"; "Como quer ser chamado?" → "Seu nome ou apelido"; Nico "Três números" (pede 4); Sol "do que você gosta"; texto dos lembretes desatualizado; Memória diz "não escreva dados de saúde" mas o resumo do dia envia água/sono/humor; "Use apenas dados fictícios" nos formulários de saúde. (`f57532d`)

---

## Etapa 2 — Falta (o que a pessoa espera e não tem)

### Geral
- [x] Tarefas atrasadas visíveis no Início e na Rotina, com "Mover para hoje" e "Concluir". (`f57532d`)
- [x] Registros pelo chat com **Confirmar / Desfazer / Editar** na própria bolha (água, gasto, tarefa, hábito, sono). (`f57532d`)
- [x] "Desfazer" no aviso depois de cada ação rápida (+ meta, excluir, concluir). (`f57532d`)
- [x] IA sempre recebe data, dia da semana, hora e o nome da pessoa; entender "sexta", "dia 10", "fiz yoga", "corri 5 km", "gastei 50 no mercado". (`f57532d`)
- [x] Usar o que os tours perguntam: Nico (dia do salário, renda, quanto guardar), Pipa (matéria, minutos, prova), Sol (gostos, orçamento), Zuri (negócio, oferta, cliente) — nas telas e no contexto da IA. (`4efc4ef`)
- [x] Resumo do dia do Juno completo: água, sono, humor, movimento, atrasadas, contas do dia, metas. (`f57532d`)
- [x] Cartões do Início seguem o dia escolhido (hoje Água/Sono/Humor mostram sempre hoje). (`f57532d`)

### Finanças
- [x] Saldo atual / "Ajustar saldo" (no tour e no estado vazio) e saldo do OFX (`LEDGERBAL`). (`f57532d`)
- [x] Receita fixa (salário), categorias de receita, mais categorias (Compras, Pets, Cuidados, Investimentos, Tarifas). (`f57532d`)
- [x] Alertas e push: conta vencida, vence hoje, vence em 3 dias; fatura do cartão. (`4efc4ef`)
- [x] Desfazer importação de extrato; desmarcar e mudar categoria na prévia; limpar descrições do banco. (`f57532d`)
- [x] Busca em todos os meses e por valor; filtros. (`f57532d`)
- [x] Botão de olho para esconder valores. (`f57532d`)
- [x] Cartão: abrir na fatura certa, pagamento parcial, gasto pela data da compra. (`f57532d`)
- [x] Parcelamento com gestão (cancelar a compra inteira). (`f57532d`)

### Saúde e Estudos
- [x] Água sem informar peso (meta padrão 2 L); peso opcional; tirar altura (não é usada). (`f57532d`)
- [x] Ficar na área depois de planejar consulta ou plano de estudos (hoje joga para a Rotina). (`4efc4ef`)
- [x] Prova de verdade: data, contagem regressiva, na agenda; plano de revisões proporcional. (`4efc4ef`)
- [x] Cartões: editar, "Difícil" diferente de "Errei", resumo no fim, aba Cartões dizendo "tudo revisado". (`4efc4ef`)
- [x] Simulado com alternativas da mesma matéria. (`4efc4ef`)

### Rotina, Lume e Metas
- [x] Uma só prioridade (hoje `prio` e `priority` do Lume brigam) e um só formulário de tarefa (com assistente e duração). (`f57532d`)
- [x] Hábito com andamento do dia (3/8 copos) e sequência de dias. (`f57532d`)
- [x] Checklist marcável direto na lista. (`f57532d`)
- [x] Foco: aviso no fim (som/notificação), registro automático, pausa de 5 min. (`4efc4ef`)
- [x] Metas automáticas (tarefas concluídas, sessões de foco, dias com hábito). (`4efc4ef`)
- [x] Excluir tarefa repetida: "só esta" ou "esta e as próximas". (`f57532d`)

### Lazer e Negócios
- [x] Dividir conta sem criar roteiro; compartilhar "quem deve quanto" no WhatsApp; nomes reais das pessoas. (`4efc4ef`)
- [x] Parada com local e "Abrir no Maps", custo editável. (`4efc4ef`)
- [x] Zuri: contatos com WhatsApp e notas, retorno atrasado em destaque, editar movimentações. (`4efc4ef`)

### Perfil e site
- [x] Trocar senha e e-mail; Ajuda / Enviar sugestão / versão do app; voltar ao Perfil nas subtelas. (`4efc4ef`)
- [x] Mostrar senha (olhinho) no login. (`4efc4ef`)
- [x] Exemplos do visitante com água, sono, humor, metas, roteiro e oportunidades. (`4efc4ef`)
- [x] Site: pedir convite / lista de espera (pessoas e empresas), preços iguais ao app, "(em breve)" no Business, tags de prévia para WhatsApp, cabeçalho fixo com "Abrir o app". (`4efc4ef`)

---

## Etapa 3 — Melhorias de experiência
- [x] Topo do Início compacto por padrão a partir do 2º acesso; no escuro, topo escuro. (`f57532d`)
- [x] Saldo antes da pizza no Resumo do Nico; estado vazio "Comece aqui" (saldo, extrato, contas fixas). (`f57532d`)
- [x] Sugestões do chat: 3–4, sem repetidas, mudando com o contexto; saudações com exemplos do que dá para fazer; rosto e nome no cabeçalho do chat. (`4efc4ef`)
- [x] Microfone coloca o texto no campo em vez de enviar sozinho; "Ouvir" lê a última resposta. (`f57532d`)
- [x] Inbox mais compacta; alerta financeiro abre a aba certa. (`f57532d`)
- [x] Evolução da Vivi com semanas anteriores; diário com filtro por mês. (`4efc4ef`)
- [x] Juntar Divisão e Acertos do Lazer. (`4efc4ef`)
- [x] Mensagens prontas dos assistentes em frases de conversa, com ação ("hoje" em vez de "20 de dez.").
- [x] Unificar os dois sistemas de arquivo da Pipa (Arquivos na nuvem × Biblioteca local). (`4efc4ef`)

## Etapa 4 — Grandes blocos
- [x] Plano Business (beta, liberado sem cobrança): organização e membros, uma família de assistentes por pessoa, funil/caixa/tarefas compartilhados, muro de privacidade (saúde e finanças pessoais nunca vão para a empresa), vagas e cobrança com CNPJ.
- [x] Gestão da assinatura (próxima cobrança, cancelar) e o que cada plano libera.
- [x] IA: campo "registro" no formato da resposta para virar rascunho confirmável; `thinkingBudget:0` e mais tokens; não gastar a cota quando o Gemini falha.

Relatórios completos de cada revisor: guardados na sessão do Claude (prints em /tmp/review/*/shots).
