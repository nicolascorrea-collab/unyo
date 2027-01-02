# Unyo · movimento e linguagem visual

Medido em 02/01/2027 no Chrome, 390 × 844. Complementa DESIGN_SYSTEM.md. Arquivos em `public/app`.

## 1. Princípios

1. Tudo nasce do toque: botão afunda, conversa abre do dedo.
2. O estado muda na hora. O movimento explica e pode ser interrompido.
3. Cabeçalho, capa, abas e rodapé ficam parados. Só o conteúdo anda, 5 a 16 px.
4. Entrada desacelera, saída é mais curta e acelera (folha: 340 entra, 225 sai).
5. Um gesto por vez. Comemoração só ao concluir.
6. A cor do assistente tinge a tela. O personagem reage, não enfeita.
7. Número muda no lugar, barra cresce de onde estava, lista abre espaço.
8. Nunca: texto deformado, giro de carregamento solto, brilho correndo, quique longo, conteúdo preso à animação.

Curvas: `--ease` cubic-bezier(.2,.8,.2,1). Mola cubic-bezier(.3,1.5,.5,1). `--lead` 510 ms (.23,.38,.16,1). `--trail` 550 ms (.32,.14,.16,1). `--fast` 180. `--slow` 320.

## 2. Movimentos

Reduzido (`.quiet` ou sistema): tudo troca na hora, salvo nota.

| Nome, gatilho | Propriedades | ms, curva | Fica parado, origem | Código |
|---|---|---|---|---|
| Pressionar | scale até 1−7/maior lado, entre .9 e .985 (156 px: .955; 42 px: .9) | 110 ease-out | área de toque | gestos.js `sink` |
| Soltar | scale 1, passa a 1,004 (botão) ou 1,008 (redondo) | 320 mola | idem | `release` |
| Aba e opção | left, right, top do fundo; estica na direção | 510 frente, 550 trás | botões e textos | continuity.js `glide` |
| Ícone escolhido | rotate −9, 3, 0; sobe 3 px | 480 (.22,.7,.24,1) | rótulo | `glide`, app.js |
| Troca de tela | sai 14 px e opacity 0; entra de 14/7 px e opacity .48 | 220 ease-out; 340 ease | barras | `page` |
| Conteúdo da aba | x ±16, y 3, opacity .48 | 340 ease | capa, abas | core.js `select` |
| Folha abre | translateY da altura | 235+.16×altura, até 360 (.19,.78,.23,1) | fundo escurece em 220 | `formMotion` |
| Folha fecha pelo X | volta à base | 225 (.42,0,.77,.36) | | `dismiss` |
| Passo na mesma folha | scale .94 e opacity .45, do toque | 300 ease | moldura | `present` |
| Conversa | círculo de 12 px até o canto; fecha em 275 | 420 (.24,.52,.22,1) | texto inteiro | `ripple` |
| Perfil, busca | scale .958, até 8/12 px, opacity | 320 (.26,.62,.21,1); sai 215 | | `liftPanel` |
| Foldy | altura real e rolagem juntas; seta 90° | formulário 470/365, fora 390/285 | resumo | continuity.js, `detailsFold` |
| Lista | entra de altura 0 e scale .94; sai igual; reordena | 320; 400 ease | vizinhos deslizam | gestos.js `lists` |
| Número | só algarismos mudados, .7em e opacity | 320 ease, +22 cada | unidade | `roll` |
| Barra | width anterior até nova | 440 ease | trilho | `BAR` |
| Tarefa | selo .8, 1.14, 1; traço 75→0; risco | 470, 460, 420 +80, ease-out | linha | studio.css `.justChecked` |
| Comemoração | 10 pontos coloridos do centro | 840 ease-out | tudo | app.js `celebrate` |
| Meta 100% | barra 460; rosto pula 7 px em 660 +300; pontos aos 520 | ease-in-out | cartão | motion.js `goalChanges` |
| Aviso | y −18, scale .96; some em 2,8 s ou 7 s com Desfazer | 380 (.2,.9,.25,1.15) | tela | app.js `note` |
| Dia, no Início | valor sai 11 px em 150; entra em 245 +92 | (.19,.74,.2,1) | rótulos, cartões | `readings` |
| Semana | números: −10 px em 145; +12 px em 260 +90 | ease | nomes dos dias, fundo | `calendar` |
| Mês | título e dias 5 px, opacity .5 | 260 ease | setas, grade | `Desk.refreshPeriod` |
| Humor | achata, sobe 4 px, −5°, fica em 1.12 | 460 (.22,.8,.25,1) | rostos vizinhos a .45 | gestos.css `moodNod` |
| Resposta | sobe 9 px e opacity 0 | 300 ease-out, +180 +300 por balão | conversa; reduzido: opacity 200 | revision.css `revealUnyo` |
| Pensando | olhos 5/−4 e −4/0; pisca | ciclos 2600 e 3000 | corpo, texto | `.typing` |
| Falando | rosto −3° a 4° | 1100 | nome | `speakUnyo` |
| Repouso | escala até 4%, ±2°, fases diferentes | 5200+260×agente | | `bodyBreathe` |
| Segurar widget | 480 abre edição; 290 levanta a 1.035 | 220 ease | grade treme ±.48° | home.js |
| Tema | tinta escorre do botão | 920 | conteúdo | motion.js `paintTheme` |
| Abertura | Juno reúne a equipe e pousa no logo; tela surge aos 5,35 s | 6,4 s; reduzido: quadro fixo | | `Motion.opening` |

Saúde, parte 2: o ponto da injeção cresce com o selo (470) e o texto sobe 5 px; a contração em curso respira em 3200; o anel de descanso fica sempre montado, para marcar a série não empurrar os botões.

Estudos (`pipa.css`): o cartão da revisão vira em 460 (.3,.7,.2,1), com as notas surgindo em 220 no espaço já reservado; o próximo entra de 22 px em 300. Resposta do simulado: só as duas alternativas mudam de cor, com selo de 470 na certa. Passo da dúvida sobe 9 px. Barras crescem da base em 500, 34 entre elas. Na espera, as linhas da folha piscam em sequência (1900) e o rosto espia na borda.

Lazer (`sol.css`, `sol-ia.js`): trocar a ideia move só a carta, 26 px com 1,6° em 340; filtros e botões não saem do lugar. "Escolha por mim": a escolha é feita antes, a fileira passa em 900 (.12,.7,.15,1) e o nome chega em 300, aos 640. Estrelas acendem em sequência, 300 cada, 40 entre elas. Carta de mesa entra em 320. Na espera, três cartões sobem 9 px em sequência (2400) e a Sol espia.

No site: personagens sobem em 800, 64 entre eles; mensagens 440, +280 cada.

## 3. Reusar

```js
modal(titulo,html,aoSalvar,agente)      // abre, troca ou anima sozinho
Desk.form(titulo,campos,'Salvar',fn)    // cabeçalho com rosto e botão fixo
Continuity.enter(el,x,y,id,atraso)      // Continuity.enter(card,0,4,'careNow')
Continuity.glide(antigo,novo,barra)     // fundo da seleção
Desk.refreshPeriod(+n)                  // conteúdo por data, com direção
Continuity.patch(el,novo,direcao)       // preserva foco e nós iguais
Continuity.dismiss()                    // fecha animado; dlg.close() corta
Gestos.ask(titulo,texto,'Excluir',fn,0) // só quando não há volta
note('Água salva',undo,'info','water')  // check, heart, water, wallet
markComplete(botao); celebrate(el); Motion.reduced(); Motion.swapIcon(botao)
Desk.artStat('spark','Últimos 30 dias','6 h 49','por noite'); Desk.meter(72)
```

Movem-se só pela classe: `.chipset`, `.carePick`, `.careSpan` (fundo); `.workRow`, `.careDose`, `.careLine` (lista e arrastar); `.careBig b`, `.workNumber` (número); `.workMeter i`, `.tbar i` (barra).

`Desk.change()` fecha a folha com corte. Para continuar nela, use `save()`, `render(false)` e altere só o nó.

Crie algo novo só para significado inédito (ex.: respirar), com as curvas acima, em `transform` ou `opacity`, dentro de `@media(prefers-reduced-motion:no-preference)` e `body:not(.quiet)`.

## 4. Linguagem visual

| | Rosto | Tom (texto, botão) | Tinta (fundo) | Objeto na capa |
|---|---|---|---|---|
| Vivi 0 | #00b68c | #036853 | #d6f7e9 | batimento |
| Nico 1 | #2464fa | #204eb8 | #dceaff | carteira e moeda |
| Lume 2 | #ff6024 | #a13a11 | #ffe3cf | relógio |
| Zuri 3 | #8054ed | #6535be | #eee3ff | trilha |
| Pipa 4 | #ec3981 | #af225a | #ffdfef | livro |
| Sol 5 | #ffa916 | #875100 | #fff0cb | mar |
| Juno 6 | #18181c | #5634b5 | #e6e0ff | ligação entre três pontos |

- **Claro:** fundo #f8f9f7, superfície #fff, texto #19191e, apoio #66666f, linha #e7e7e6, `--pale` #f2f2f4, destaque #6442cc.
- **Escuro:** #151519, superfície oklch(25.5% .014 286), apoio oklch(79% .016 286). Cartão tingido vira 13% da tinta sobre a superfície. Botão usa tinta com texto #19191e. Tom nunca é texto no escuro.
- **Medidas de Saúde:** sono #7655e0, água #2184e8, humor #e2557f (no gráfico #ef9a2c), movimento #00a680, pressão #ed506a. A cor é do dado.
- **Tipografia:** OpenAI Sans, corpo 16/1,4 e −.026em. Saudação 44, −.072em. Título da folha 21, de painel 20 a 22, peso 700, −.045 a −.05em. Valor 19 a 36, peso 600 a 700. Linha 16/540. Apoio 13 a 14/450. Quanto maior, mais apertado. `tabular-nums` nos números.
- **Espaço:** página 16, entre cartões 16, dentro 20 (pequenos 16), seções 24, título ao conteúdo 12.
- **Raios:** cartão 22, folha 28, bloco interno 18 a 21, campo 17, dia 14, botão cápsula.
- **Sombra:** quase nenhuma (`0 2px 4px #16162a03`). Profundidade vem da cor. Forte só em aviso, barra flutuante e item levantado.
- **Botões:** um principal no tom, 48 px; secundário `--pale`; terceiro só texto. Lado a lado, principal primeiro. Preto #19191e fica em "Falar com" e na conversa.
- **Ícones:** grade 24, traço 1,8, pontas redondas, sem preenchimento. 17 no rótulo, 21 na grade, 34 no vazio. Direto na superfície.
- **Personagens:** base 100 × 100, visor 48 × 26, olhos 7 × 14. `face(0,43)` no cabeçalho, 64 a 88 protagonista. Inclinação 5 a 10°. Sem boca, braço ou adereço no rosto. Um por cartão.

**O que deixa os cartões bonitos:** tinta cheia de borda a borda; rótulo 14 a 18 com ícone no tom; um valor grande com unidade menor; uma linha de apoio; desenho à direita ocupando perto de 30%; ação no rodapé após linha de 14%. Quatro níveis, nada mais. O saldo do Nico soma arcos brancos a 7%.

## 5. Receitas

CSS de apoio, testado nos dois temas:

```css
.arriving{display:grid;gap:12px}.arriving>:nth-child(2){--n:1}.arriving>:nth-child(n+3){--n:2}
.dark dialog .toolArt{background:color-mix(in srgb,var(--tint) 13%,var(--surface));color:var(--tint)}
.dark dialog .vTraining strong{color:var(--tint)}.dark dialog .vTraining b{background:var(--tint)}
@media(prefers-reduced-motion:no-preference){
 body:not(.quiet) .arriving>*{animation:revealUnyo .3s ease-out backwards;animation-delay:calc(120ms + 60ms*var(--n,0))}
 body:not(.quiet) .viviWait .face g{animation:eyeSearch 2.6s ease-in-out infinite}
 body:not(.quiet) .viviWait .face rect:not(:first-child){animation:blinkUnyo 3s infinite}
 body:not(.quiet) :is(.viviDays .justChecked,.careDose.justChecked .careCheck){animation:sealTask .47s ease-out}
 body:not(.quiet) :is(.viviDays .justChecked,.careDose.justChecked .careCheck) path{stroke-dasharray:75;animation:drawMark .46s ease-out}
}
```

1. **Destaque.** Tinta, rótulo, frase de até 5 palavras, apoio. `Desk.artStat('spark','Últimos 30 dias','6 h 49 por noite','15 min a mais')`.
2. **Vazio.** `.careEmpty`: ícone 34, pergunta 28, apoio 18 até 290 px, uma ação. Sem gráfico vazio. Entra com a aba.
3. **Espera da IA.** O objeto lido continua visível: foto com raio 22, rosto 76 sobreposto 46 px na borda, frase do que acontece. Olhos procuram, corpo quieto. `'<div class="viviWait">'+face(0,76)+'<p>Procurando os alimentos.</p></div>'`.
4. **Resultado chegando.** `<div class="arriving">`: destaque, valor, detalhes, aos 120, 180 e 240 ms. Botão visível desde o início. Na conversa, `.reply` com atraso de .18 + .30 por balão.
5. **Calendário que se marca.** Folha aberta, só o dia reage: `b.classList.add('on','justChecked');b.innerHTML=icon('check',17)`. Ao desmarcar, sem selo.
6. **Progresso.** `.vTarget` com `Desk.meter(p)`: nome, número, barra, contexto. Não zere a barra a cada abertura.
7. **Confirmação.** Comum: `note(texto,undo,'info','heart')`. Tarefa ou dose: selo. Passagem para 100%: `celebrate(rosto)` uma vez, 360 a 520 ms depois.
8. **Antes e depois.** Duas linhas `.vTraining` na mesma escala, valores sempre escritos: `'<div class="vTraining"><span>Antes</span><i><b style="width:70%"></b></i><strong>6 h 45</strong></div>'`. Crescem em 550, segunda +60. Conclusão abaixo em `.vDelta`.

## 6. O que fica com cara de Claude

| Errado, visto nas telas novas | Certo |
|---|---|
| Leitura e exame como documento: h3, parágrafo cinza, lista com marcador | Destaque com tinta, um número, 2 blocos `.vReading`; perguntas como `.workRow` |
| Folha branca sem rosto (foto, teste, doses) | Cabeçalho `.entrySheet`, como Água e Sono |
| "Lendo" some com a foto e mostra rosto parado | Receita 3 |
| Conclusão do teste em cinza, menor que o nome | Veredito 23 a 25 e receita 8 |
| Dias cheios idênticos, sem hoje nem visto | Visto de 17, hoje com contorno no tom |
| Marcar um dia fecha a folha | Receita 5 |
| Calorias e nutrientes em frase corrida | Valor grande e três números em `.workScale` |
| Dose muda sem reação | `.justChecked` |
| Descanso só troca texto do botão | Anel `.timer` no tom da Vivi (o padrão é laranja do Lume), número de 48 |
| Aviso legal grande | Uma linha `.careFoot` no fim |

## 7. Conferência quadro a quadro

`quadros.py` monta a folha de quadros nos dois temas e avisa se algo passa da largura. Os exemplos de uso estão no topo do arquivo.

- [ ] 0, 60, 120, 200, 300 e 500 ms: nenhum salto ou texto cortado.
- [ ] A linha da capa cabe em uma linha a 320 px em todos os estados, senão a tela inteira desce.
- [ ] Origem é o controle tocado. Barras não mexeram.
- [ ] Toque repetido e inversão partem do ponto visível.
- [ ] Último quadro igual à tela sem animação. Salvar, fechar e desfazer vistos.
- [ ] Claro, escuro, 320 e 390 px. Movimento reduzido mostra tudo.
- [ ] Uma ação principal, um personagem, até quatro níveis de texto.
- [ ] Lado a lado com Água, Sono ou Saldo, parece do mesmo autor.
