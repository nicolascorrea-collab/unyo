# Unyo · Lazer (Sol)

Feito em 02/01/2027, depois de comparar cerca de 40 apps de viagem, divisão de conta, passeios, listas, convites e diário.

## O que decidimos

- **O Unyo não briga com catálogo.** Google Maps tem os lugares, Sympla tem os ingressos, Letterboxd tem a comunidade. A diferença é responder "cabe no meu tempo, no meu bolso, com estas pessoas e do meu gosto", e seguir até o convite, a conta e a lembrança.
- **Toda sugestão diz o motivo.** Gosto, tempo lá fora, companhia e orçamento entram na escolha, sem gastar a IA.
- **Dividir conta não tem limite.** É a maior queixa do Splitwise. A soma das partes é sempre igual ao total, até o centavo, e tudo pode ser exportado.
- **O app não movimenta dinheiro.** Monta o Pix com o valor, e a pessoa envia. Ninguém é marcado como pago sozinho.
- **A IA não inventa lugar.** Ela não vê horário nem preço. O botão procura no mapa e a tela pede para conferir.
- **Lazer não vira cobrança.** Não há sequência de dias nem meta de diversão. Dá para marcar um plano sem hora, com o aviso de que assim é mais fácil deixar passar.

## Arquivos

| Arquivo | Papel |
| --- | --- |
| `public/app/passeio.js` | Contas puras: divisão, acertos, Pix, feriados e folgas, mala, sorteio, escolha de ideia. `node tests/passeio.test.mjs` |
| `public/app/ideias.js` | 63 ideias prontas. As 12 primeiras não mudam de lugar, porque as salvas antigas guardam a posição |
| `public/app/areas/sol.js` | Passeios, roteiros, mala, reservas, tempo, direitos e orçamento |
| `public/app/sol-grupo.js` | Gastos, acertos, Pix, convites e amigo secreto |
| `public/app/sol-ia.js` | Tudo que usa IA, listas, memórias, jogos de mesa e conversa |
| `public/app/sol.css` | Só as cores da Sol e as peças próprias. O resto vem de `pipa.css` |
| `public/app/convite.*`, `public/app/sorteio.*` | Páginas que o amigo abre sem conta |
| `supabase/functions/lazer` | IA: `ideias`, `roteiro`, `conta`, `reserva`, `recomendar`, `lista`, `mesa`, `retro`. Sem IA: `tempo` e `cidade` |
| `supabase/migrations/202701020005_convites.sql` | Convites e respostas, sempre cifrados |

Teste completo: `python sol_test.py` (e `W=320 python sol_test.py`). Função: `node --no-warnings tests/lazer_fn.mjs`. Banco: `node tests/convites_sql.mjs`, com PGlite instalado.

## Dados no estado da conta

| Chave | Conteúdo |
| --- | --- |
| `outings` | Roteiro: `id, name, date, until, people, limit, members, style, bag, books, check, themes`, `invite` (votação de origem) e `share` (link do roteiro). Conta avulsa: `standalone`. Gasto: `id, name, date, amount, from`, com `participants` (por igual) ou `parts` (centavos de cada um), e `cur, orig, rate` em outra moeda. Acerto: gasto com `to` |
| `tasks` | Paradas do roteiro: `trip, stop` (número da parada), `cost, place, duration`. Reserva na agenda: `book` |
| `solFavorites`, `solKept`, `solIdeas`, `solDone` | Ideias salvas (posição), salvas da IA, últimas da IA e as 15 mais recentes já marcadas |
| `shelf` | Listas: `id, t, kind, st` (`quero`, `indo`, `feito`), `r` (nota de 1 a 5), `at` (onde parou), `y, by, min, note`. Até 1.500 |
| `moments` | Memórias: `id, t, date, r, best, who, tag, trip, photo`. Até 2.000 |
| `invites` | Convites criados, com a chave. `secret`: o sorteio em aberto |
| `profile.leisure` | `likes`, `budget` em reais e `city` |

Só no aparelho: chave Pix (`unyo.pix`), previsão (`unyo.weather`) e fotos das memórias (IndexedDB `unyo-momentos`). Trocar de aparelho não leva as fotos.

## Contas

- **Divisão:** centavos que sobram vão para quem tem a maior fração. Na conta por item, serviço e desconto seguem a proporção do consumo.
- **Acertos:** primeiro os pares que zeram juntos, depois o maior devedor com o maior credor. Resolve com poucas transferências, sem garantir o mínimo em todo caso.
- **Quem entra depois** não divide os gastos antigos.
- **Folgas:** feriados nacionais, mais Carnaval e Corpus Christi, marcados como facultativos. Feriado local não entra.

## Convites

O texto e as respostas são cifrados no aparelho (AES-GCM de 256 bits). A chave viaja depois do `#`, que o navegador não envia ao abrir o link. Ela também fica em `state.invites`, para quem criou ler em outro aparelho, então a conta guardada no servidor tem a chave. A cifra protege contra quem só vê a tabela de convites, não contra quem tem acesso ao banco inteiro. O servidor guarda ainda as datas e um número por resposta. Limites: 20 convites por conta, 60 respostas por convite, 90 dias. Quem tem o link lê tudo, e isso está escrito na tela. O amigo secreto não passa pelo servidor.

## Fontes de dados

| Fonte | Uso | Regra |
| --- | --- | --- |
| MET Norway | Previsão, pela função, guardada por 3 horas | CC BY 4.0, com crédito |
| Nominatim (OpenStreetMap) | Achar a cidade, só ao tocar em Procurar | Até 1 pedido por segundo no total, com crédito. Antes de crescer, trocar por um serviço próprio ou pago |
| Wikidata | Ano, autor e duração, só quando a pessoa pede | CC0 |
| Frankfurter | Cotação de referência | Livre, sem chave |

Ficaram de fora: Open-Meteo grátis, TMDB, IGDB e Google Books, que restringem app pago. Não achamos agenda nacional de eventos aberta e confiável.

## Conversa, sem gastar a IA

"Quero ver Duna" (na conversa da Sol) ou "quero ver o filme Duna", "assisti Cidade de Deus, nota 9", "paguei 180 no jantar com Ana e Bia, divide". Negação, outra pessoa, saúde, dinheiro e estudo ficam para os outros.
