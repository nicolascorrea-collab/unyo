# Unyo · toque e movimento

O movimento responde ao gesto e ajuda a acompanhar a mudança. A pessoa pode tocar de novo antes de ele terminar. O conteúdo e a ação já devem estar disponíveis durante a transição.

## Componentes compartilhados

| Situação | Regra | Implementação em public/app |
| --- | --- | --- |
| Botão, linha de ação ou resumo expansível | Ajustar a pressão ao tamanho da superfície em 110 ms. Soltar em 320 ms. Preservar o foco por teclado e o espaço do botão. | gestos.js · sink e release |
| Ação redonda isolada | Reservar 44 px. Em fileiras densas, priorizar a altura e manter espaço entre ações. | studio.css · --tap-size |
| Seleção em uma faixa | A borda da frente chega em 510 ms e a de trás em 550 ms. Ao inverter, continuar do ponto visível. Usar lilás na navegação e na Rotina. Preservar a cor do agente nas abas internas. | studio.css · --lead, --trail e --selection, continuity.js · glide |
| Troca de semana | Manter os botões e o foco. Os números anteriores saem em 145 ms. Os novos começam aos 90 ms e chegam em 260 ms. | continuity.js · calendar |
| Limite da rolagem | Todas as telas seguem Notificações. O navegador controla a resistência e o retorno nas bordas. A intensidade depende do aparelho. | style.css e studio.css · overscroll-behavior-y: contain |
| Perfil, busca e avisos | Aproximação em 320 ms. Uma abertura por vez. | continuity.js · liftPanel |
| Conversas e resumo | Revelar desde o toque até o canto mais distante em 420 ms. Recolher em 275 ms. O texto mantém seu tamanho. | continuity.js · ripple |
| Formulário | Subir pela base conforme a distância, até 360 ms. Voltar em 225 ms. | continuity.js · formMotion |
| Capa de um agente | Manter a capa fixa durante as trocas. O conteúdo aparece em 340 ms. | areas/core.js · select |

## Edição de widgets

No Início, Family e Business, segurar o corpo por 480 ms abre a grade. Dentro dela, 290 ms levantam o cartão. Um deslize a partir de 8 px antes desse prazo mantém a rolagem. A alça permite mover imediatamente e o canto inferior altera o tamanho. Manter alternativas por botão e espaço para cancelar antes de restaurar.

## Ao criar uma tela

- Usar botões nativos, nome acessível e seleção com aria-pressed quando aplicável. Manter ações indisponíveis sem reação de toque.
- Reservar gestos de personagem para o toque ou a chegada a um estado. Evitar repetir uma apresentação a cada letra digitada.
- Manter a rolagem nativa até as bordas. Usar `overscroll-behavior-y: contain` em painéis com rolagem própria para evitar que o gesto passe à tela de trás. Reservar o arrasto manual para gestos de edição.
- Em mudanças de data, preservar a estrutura com Continuity.patch. Para novas abas, manter a barra e usar Continuity.glide. Evitar animar o mesmo painel simultaneamente em CSS e JavaScript.
- Respeitar Reduzir animações do app e do sistema. Usar Motion.reduced() em JavaScript e a combinação de prefers-reduced-motion e body:not(.quiet) em CSS.

## Como conferir

Com o diretório public servido em localhost na porta 3010 e Playwright disponível, executar python gestures_test.py, python design_test.py, python motion_test.py, python micro_test.py e python period_test.py. Para outra porta, definir UNYO_TEST_URL com o caminho /app/?exemplos=1.

No iPhone, testar também a busca com teclado aberto, rolagem nas duas pontas e mudança de semana com toques seguidos. Confirmar que o cabeçalho e o rodapé permanecem no lugar e que o último dia escolhido corresponde aos dados exibidos.

## Clareza antes da quantidade

- Cada tela começa pela decisão mais útil naquele momento. Quando ainda não há dados, o primeiro toque inicia um registro. Evitar filtros, gráficos e históricos vazios.
- Quando há dados, mostrar o último valor com data e unidade. Um toque abre os detalhes. O sinal de mais adiciona um registro sem exigir que a pessoa entre no histórico.
- Mostrar controles de período quando houver resultados a comparar. Identificar claramente quando o último valor disponível estiver fora do filtro selecionado.
- Manter uma ação principal por etapa. Deixar configurações e campos opcionais próximos do que modificam, recolhidos quando não forem necessários.
- A navegação de áreas fica acima das abas internas e abaixo do cabeçalho e rodapé fixos. Em altura reduzida o menu deve rolar internamente. Verificar se cada opção pode ser tocada, inclusive com o menu aberto sobre a aba ativa.
- A troca de contexto preserva as barras. Movimentos curtos acompanham a seleção, respeitando a preferência de redução de movimento.

## Deixar claro quando cada ação acontece

- Em todo registro, identificar o que aconteceu e quando. Usar data e hora atuais como ponto de partida quando fizer sentido e mostrar os campos editáveis antes de salvar. Uma nova medição acrescenta uma entrada ao histórico, mesmo se já houver outra no mesmo dia. Uma edição modifica apenas o registro escolhido.
- Separar o que já aconteceu do que está planejado. Usar verbos específicos como “Registrar treino” e “Planejar treino”. Distinguir a dose de hoje do cadastro contínuo do remédio.
- Em telas de acompanhamento, identificar explicitamente “Última medição”, “Hoje” ou o período exibido. Os filtros pertencem ao histórico e não alteram a data de um novo registro. Na confirmação, mostrar a data efetivamente salva.
- Em exames, ordenar pela coleta. Distinguir mudança numérica, posição em relação à referência e avaliação clínica. Não interpretar direção como benefício. Quando faltarem limites ou forem diferentes, explicitar a limitação.

Movimento, receitas e conferência quadro a quadro: [MOVIMENTO.md](MOVIMENTO.md).
