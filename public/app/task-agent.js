// Classificador local por vizinhos mais próximos. Cada exemplo é uma intenção curta.
// Só a descrição entra no modelo. Não armazena dados nem usa a cota de conversas.
const taskAgent=(()=>{
 const examples=[
  'consulta médico dentista pediatra psicólogo terapia fisioterapia nutricionista dermatologista oftalmologista exame vacina remédio medicamento farmácia hospital saúde academia musculação corrida correr caminhada caminhar treinar treino yoga pilates água hidratação dormir sono alongamento natação checkup cardiologista ortopedista',
  'boleto fatura aluguel imposto iptu ipva salário orçamento finanças despesas extrato banco pix investimento investir poupar economia dívida parcela mensalidade reembolso pagamentos cartão transferir depositar cobrar pagar quitar',
  'tarefa limpar faxina arrumar organizar mercado compras buscar levar encomenda lavar consertar',
  'cliente lead proposta empresa fornecedor contrato negócio vendas prospectar negociação reunião comercial campanha estoque empreendedorismo equipe faturamento venda marketing funcionário',
  'estudar estudos prova revisar revisão aula faculdade escola curso inglês espanhol matemática leitura ler livro capítulo flashcards simulado pesquisa pesquisar tese tcc vestibular enem lição aprender trabalho escolar graduação',
  'cinema filme passeio viagem viajar roteiro férias hotel praia parque jantar festa aniversário show restaurante teatro ingressos amigos trilha piquenique lazer churrasco passagem museu podcast série',
  'resumo balanço retrospectiva'
 ]
 const words=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[a-z]+/g)||[]
 const grams=w=>new Set(Array.from({length:w.length-2},(_,i)=>w.slice(i,i+3)))
 const corpus=examples.flatMap((s,id)=>words(s).map(w=>({w,id,g:grams(w)})))
 function classify(name){
  const tokens=words(name),text=tokens.join(' ')
  if(/^(pagar|quitar|transferir|depositar|economizar|guardar dinheiro|fazer pix)\b/.test(text))return 1
  if(/^(estudar|aprender|revisar para|ler sobre|pesquisar sobre)\b/.test(text))return 4
  if(/\b(nota fiscal|reuniao de vendas|orcamento para cliente)\b/.test(text))return 3
  if(/\b(planejar|organizar) (a )?(semana|rotina|meu dia|o dia)\b/.test(text))return 6
  const scores=examples.map(()=>0)
  for(const [i,w] of tokens.entries()){
   if(w.length<3)continue
   const g=grams(w)
   let best=0,id=2
   for(const sample of corpus){
    if(w===sample.w){best=1;id=sample.id;break}
    if(w.length<5||sample.w.length<5)continue
    let common=0
    for(const gram of g)if(sample.g.has(gram))common++
    const similarity=2*common/(g.size+sample.g.size)
    if(similarity>best){best=similarity;id=sample.id}
   }
   if(best>=.71)scores[id]+=best/(1+.08*i)
  }
  // Verbos genéricos como "buscar" não devem superar "remédio".
  scores[2]*=.25
  const high=Math.max(...scores)
  return high?scores.indexOf(high):2
 }
 return (name,previous)=>{
  if(previous?.visit)return 0
  if(previous?.trip)return 5
  if(previous?.exam)return 4
  if(previous?.deal)return 3
  if(previous?.agent!=null&&(previous.project||previous.name?.trim()===name.trim()))return previous.agent
  return classify(name)
 }
})()
