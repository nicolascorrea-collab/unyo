# Unyo · Estudos (Pipa)

Feito em 02/01/2027, depois de comparar cerca de 30 apps de estudo.

## O que decidimos

- **O Unyo não briga com banco de questões.** MEC Enem, Gemini, Qconcursos e Gran já têm isso. A diferença é juntar prova, rotina, erros e revisão no mesmo lugar.
- **Uma coisa por vez.** A tela Hoje sugere um passo e diz o motivo.
- **A IA propõe, a pessoa escolhe.** Todo cartão criado mostra o trecho de onde saiu ou avisa que não tem trecho.
- **Pista antes da resposta.** Estudos com IA aberta mostram nota maior durante o uso e pior depois, sem ela.
- **Sem culpa.** Plano atrasado se refaz. Não há sequência de dias, vidas nem bloqueio.
- **Nota de redação é estimativa de treino.** A tela diz isso sempre.

## Arquivos

| Arquivo | Papel |
| --- | --- |
| `public/app/estudo.js` | Contas puras: memória, plano, notas, busca no material, importação. Testes em `tests/estudo.test.mjs` |
| `public/app/areas/pipa.js` | Hoje, cartões, revisão, sessão de estudo, evolução |
| `public/app/pipa-prova.js` | Provas, plano e matérias |
| `public/app/pipa-ia.js` | Tudo que usa IA, praticar, redação e conversa |
| `public/app/pipa.css` | Visual e movimento |
| `supabase/functions/estudos` | IA: `material`, `questoes`, `duvida`, `explicar`, `ensinar`, `redacao`, `edital`, `horario`, `perguntar`, `leitura` |

Teste completo: `python pipa_test.py` (e `W=320 python pipa_test.py`). Função: `node tests/estudos_fn.mjs`. Publicar a função: `supabase functions deploy estudos`.

## Dados no estado da conta

| Chave | Conteúdo |
| --- | --- |
| `cards` | `id, topic, question, answer, next`; memória em `s` (estabilidade), `d` (dificuldade), `last`, `n`, `miss`; `why` 0 a 3 quando está no caderno de erros; `from` é o trecho de origem. Até 3.000 cartões ou 1,1 MB, porque a conta inteira tem limite de 2 MB |
| `reviews` | Por dia: errei, difícil, acertei, fácil, novos. 400 dias |
| `sessions` | As do Lume. As de estudo têm `study` com a matéria |
| `subjects` | Notas (`v` vazio quando ainda não aconteceu), faltas, horários, peso |
| `tasks` | Prova com `exam, examId, topics, daily, week`. Dias do plano com o mesmo `examId` e os assuntos em `subs` |
| `questions` | Questões criadas pela IA, até 250 |
| `quizzes`, `drill` | Resultados e simulado aberto |
| `essays`, `digests`, `essayDraft` | Até 25 redações, 60 resumos e o rascunho enviado para correção |

Arquivos da biblioteca continuam só no aparelho (IndexedDB) ou nos arquivos da conta.

## Contas

- **Memória:** FSRS-6 com 90% de retenção, pesos padrão, conferido contra a biblioteca ts-fsrs. O FSRS-7 saiu há poucos dias e ainda não está no Anki estável, então ficou para depois.
- **Prova marcada:** o cartão da matéria volta em no máximo 12%, 22% ou 34% do tempo que falta (difícil, acertei, fácil) e nunca depois da véspera. Os percentuais são escolha nossa, a partir dos intervalos de Cepeda e outros (2008).
- **Cartão antigo:** o intervalo já cumprido (3, 7, 14, 30 ou 60 dias) vira a estabilidade inicial.
- **Plano:** difícil 50 min, médio 35, tranquilo 20; revisões de 10 ou 15 min a 30% do tempo que falta (20% e 55% nos difíceis); simulado perto de 80% e último dia para erros. Com pouco tempo, cada assunto encolhe até a metade. O que ainda não cabe é avisado.
- **Faltas:** 25% é o padrão editável. Não existe regra única de nota mínima no Brasil.

## Salvar

Na revisão, cada resposta vale na hora, mas o envio à conta é agrupado: a cada 12 s, ao terminar, ao fechar ou ao sair do app.

## Conversa, sem gastar a IA

“Estudei 40 min de história”, “cria um cartão de bio: o que é ATP? energia da célula”, “tenho prova de química dia 20 às 10h”, “faltei na aula de física”, “tirei 7,5 na prova de história”.

Fora da conversa da Pipa e do Juno, prova, nota e falta só são entendidas quando a matéria já existe. Negação, outra pessoa, saúde, dinheiro e pedido misturado ficam para os outros assistentes ou para a IA.
