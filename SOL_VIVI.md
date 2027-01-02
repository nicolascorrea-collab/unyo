# Lazer e Saúde na Unyo

O Lazer foi refeito em 02/01/2027. As regras atuais estão em `LAZER.md`.

## O que orientou o Sol

| Referência consultada | Decisão na Unyo |
| --- | --- |
| [Sympla](https://www.sympla.com.br/) e [Fever](https://feverup.com/pt/sao-paulo) organizam descobertas por interesse e cidade. | Priorizar gostos informados, filtrar pelo tempo disponível e sugerir alternativas gratuitas. Os modelos de passeio são locais, sem catálogo de eventos em tempo real. |
| [Wanderlog](https://wanderlog.com/) reúne planejamento, orçamento e itinerário. [Google Maps](https://www.google.com/maps/about/) facilita explorar lugares e guardar ideias. | Guardar favoritos, procurar lugares no Maps, confirmar paradas na agenda e abrir um convite no WhatsApp. A sugestão de horário usa os blocos do Lume, sem estimativa de trânsito. |
| [Splitwise](https://www.splitwise.com/) e [Tricount](https://www.tricount.com/) acompanham saldos entre amigos. | Selecionar os participantes de cada gasto. A pessoa que pagou pode ter adiantado o total sem consumir. A divisão dos centavos é determinística e mantém os dados antigos. |

O orçamento mensal considera os lançamentos negativos de Lazer até hoje. O teto sugerido por pessoa é editável. A previsão para o Nico é opcional e não cria pagamento.

## Saúde

As rotas existentes continuam de 0 a 4. Ciclo, Métricas, Exames e Alimentação ficam em `#saude/5`, `#saude/6`, `#saude/7` e `#saude/8`.

A estimativa de início usa a mediana dos seis intervalos mais recentes. Um registro isolado usa uma estimativa inicial de 28 dias. A aplicação suspende a previsão diante de intervalos muito variáveis ou registros possivelmente incompletos. Esses critérios de apresentação não são parâmetros clínicos. O recurso não prevê fertilidade e não deve orientar contracepção.

A leitura de laudos usa PDF.js no dispositivo. A comparação avulsa aceita dois laudos. Para manter o histórico, a pessoa pode escolher vários PDFs com texto, revisar arquivos de Saúde da conta ou digitar os indicadores. O leitor reconhece um conjunto limitado de nomes, unidades e formatos brasileiros. A leitura de PDF continua local. Em 02/01/2027 entrou a foto do laudo, opcional: a imagem vai ao Gemini depois da permissão e de a pessoa poder cobrir os dados pessoais. Os resultados conferidos seguem só no IndexedDB. Confira a identidade, os métodos, as amostras, as datas, os valores e as referências originais. A alteração de um valor não equivale a uma conclusão clínica.

O histórico de exames fica no IndexedDB do navegador, separado por perfil. Visitantes no mesmo navegador compartilham o perfil de visitante. Os resultados não entram no diário, no chat ou no texto para compartilhar com o médico. A opção **Criar cópia protegida** inclui os resultados conferidos, sem os PDFs. **Restaurar cópia** exige a senha, mostra os registros para conferência e mantém o histórico existente. Uma cópia perdida ou esquecida não pode ser recuperada pelo servidor. Não há sincronização automática de exames entre aparelhos.

O arquivo `.unyo` tem limite de 5 MB. A versão 1 usa o cabeçalho ASCII `UNYO-LABS-1`, sal aleatório de 16 bytes, IV de 12 bytes e JSON UTF-8 protegido com AES-GCM de 256 bits. O cabeçalho é autenticado. A senha deriva a chave com PBKDF2-SHA256 e 600 mil iterações.

## Verificação

Com `public/` em localhost na porta 3010, rode `python care_test.py`, `python tests/health_copy.py` e `python tests/health_pdf.py`. Os dois primeiros aceitam `WEBKIT=1`. Os testes locais de domínio são `node tests/sol_vivi.mjs` e `node tests/vivi_weight.mjs`. Use dados fictícios nos testes. A validação em iPhone físico deve incluir o app instalado, a barra do teclado, cópia e restauração pelo app Arquivos e lembretes com o app fechado.

## Saúde com IA (02/01/2027)

`public/app/vivi-ia.js` reúne o que a Vivi faz com IA fora da conversa. O servidor é a função `supabase/functions/saude` (modos `foto`, `leitura`, `consulta`, `exame`), com o mesmo limite diário das conversas.

- **Foto:** prato, caixa de remédio, receita, laudo, visor de aparelho, vacina ou pedido. A imagem é reduzida no aparelho, pode ser pintada com o dedo e não é guardada. O resultado vira cartão para confirmar na conversa. Laudo passa pela mesma conferência dos PDFs.
- **Permissão:** `state.memory.healthScope = 2` cobre fotos e 30 dias. Quem permitiu antes (`healthChat` sem escopo) só envia o dia de hoje até permitir de novo.
- **Leitura do mês:** usa o resumo da consulta sem o nome. Fica em `state.healthRead`. Pede 5 dias com registro.
- **Teste de 14 dias:** `state.trial` e `state.trials`. Compara a medida nos dias feitos com os 14 anteriores, com no mínimo 4 registros de cada lado. Não aceita mudança em remédio, dose ou jejum.
- **Remédios:** `every` (a cada N dias, contado de `start`), `how` (como tomar) e `archived` (excluído, com histórico preservado).
- **Alimentação:** `protein`, `carbs` e `fat` em gramas, sempre estimativas e sempre editáveis.
- **Interação entre remédios:** de propósito, o app não confere. A lista para o farmacêutico existe para isso.

Teste local: `python vivi_ia_test.py` (IA simulada).

## Saúde, parte 2 (02/01/2027)

Arquivos: `vivi-mais.js`, `treino.js`, `codigo.js`, `medico.html` e `medico.js`. Teste: `python vivi_mais_test.py`.

- **Pessoas de quem cuido:** `state.careFor` e `who` no remédio e na consulta. `Care.meds()` traz todos e `Care.mine()` só os meus. Resumo, IA, ficha de emergência, farmacêutico e adesão usam só os meus. O aviso na tela bloqueada não diz de quem é.
- **Adiar:** `state.snoozes[dia]['id hora'] = 'HH:MM'`, só no mesmo dia. `push_care` cala o horário original e avisa no novo. O aviso para a pessoa de confiança continua contando do original. O iPhone não aceita botões na notificação, então o toque abre Remédios, onde Adiar está à mão.
- **Injeção:** `sites` (regiões da receita) e `spots` (últimas 40 aplicações). Sugere o lugar que descansou mais e evita repetir a região.
- **Medida própria:** `state.measureKinds`. Use sempre `Care.KINDS` ou `Care.kindOf`, nunca uma lista fixa.
- **Gestação:** `profile.health.baby.due`. Liga `food.care`, que tira calorias e meta de peso. Textos da Caderneta Brasileira da Gestante e do Calendário de Vacinação da Gestante de 2026. A caderneta não ensina a contar movimentos do bebê em casa, por isso não há contador.
- **Treino guiado:** em andamento fica em `state.live`. Ao encerrar vira um treino comum, com `done` por série.
- **Código de barras:** leitor do navegador quando existe, `vendor/ean.js` nos outros. Guarda 60 produtos no aparelho.
- **Link do médico:** AES-GCM no aparelho, chave depois do `#`. Funções `doctor_link_*` e tabela `private.doctor_links`, com limpeza de hora em hora. Exames não entram, porque ficam só no aparelho.
- **Limite da IA:** a devolução de pedido usa `refund_ai_for`, só do servidor.
