# Lazer e Saúde na Unyo

## O que orientou o Sol

| Referência consultada | Decisão na Unyo |
| --- | --- |
| [Sympla](https://www.sympla.com.br/) e [Fever](https://feverup.com/pt/sao-paulo) organizam descobertas por interesse e cidade. | Priorizar gostos informados, filtrar pelo tempo disponível e sugerir alternativas gratuitas. Os modelos de passeio são locais, sem catálogo de eventos em tempo real. |
| [Wanderlog](https://wanderlog.com/) reúne planejamento, orçamento e itinerário. [Google Maps](https://www.google.com/maps/about/) facilita explorar lugares e guardar ideias. | Guardar favoritos, procurar lugares no Maps, confirmar paradas na agenda e abrir um convite no WhatsApp. A sugestão de horário usa os blocos do Lume, sem estimativa de trânsito. |
| [Splitwise](https://www.splitwise.com/) e [Tricount](https://www.tricount.com/) acompanham saldos entre amigos. | Selecionar os participantes de cada gasto. A pessoa que pagou pode ter adiantado o total sem consumir. A divisão dos centavos é determinística e mantém os dados antigos. |

O orçamento mensal considera os lançamentos negativos de Lazer até hoje. O teto sugerido por pessoa é editável. A previsão para o Nico é opcional e não cria pagamento.

## Saúde

As rotas existentes continuam de 0 a 4. Ciclo, Métricas e Exames ficam em `#saude/5`, `#saude/6` e `#saude/7`.

A estimativa de início usa a mediana dos seis intervalos mais recentes. Um registro isolado usa uma estimativa inicial de 28 dias. A aplicação suspende a previsão diante de intervalos muito variáveis ou registros possivelmente incompletos. Esses critérios de apresentação não são parâmetros clínicos. O recurso não prevê fertilidade e não deve orientar contracepção.

A leitura de laudos usa PDF.js no dispositivo. A aplicação baixa da pasta privada apenas os dois PDFs escolhidos. É possível digitar os pares sem anexar documentos. O leitor reconhece um conjunto limitado de nomes, unidades e formatos brasileiros. Não há OCR nem consulta a modelos externos. A pessoa deve conferir a identidade, os métodos, as amostras, as datas, os valores e as referências originais. Nenhuma comparação é salva no chat ou no diário.

## Verificação

Execute `node tests/sol_vivi.mjs`. Antes de liberar para usuários, valide também a passagem do gesto horizontal para a rolagem vertical, o acesso às oito abas, o cabeçalho e rodapé no Safari instalado, em temas claro e escuro, e a leitura de laudos fictícios com texto selecionável na conta de teste.
