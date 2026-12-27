// Reconhece a categoria de um gasto pelo nome, mesmo no formato do banco ("Pagamento Pix 99 Food Ltda", "EBN*HELPHBOMAXCOM").
// Ordem: 1) regra que a pessoa ensinou; 2) marcas e expressões (a mais longa vence); 3) palavras comuns, na ordem da tabela.
// Nas listas, * no fim aceita continuação (drogari* = drogaria, drogarias). Evite palavras que também são sobrenome (Luz, Costa, Leite).
const Categorize=(()=>{
 const BRANDS={
  Alimentação:'ifood|ifd|rappi|uber eats|ubereats|99 food|99food|aiqfome|keeta|ze delivery|james delivery|mcdonald*|mc donald*|arcos dourados|burger king|bk brasil|zamp|subway|habibs|habib s|giraffas|outback|starbucks|kfc|bobs|bob s|pizza hut|dominos|domino s|spoleto|china in box|coco bambu|madero|cacau show|kopenhagen|brasil cacau|oggi|chiquinho|casa do pao de queijo|frango assado|graal|rei do mate|pao de acucar|carrefour|assai|atacadao|sams club|sam s club|st marche|oba hortifruti|hirota food*|hirota super*|mambo|extra hiper*|extra super*|supermercado*|supermercado dia|dia brasil|mercado extra|sonda|savegnago|zaffari|guanabara|mundial supermercados|prezunic|hortifruti*|natural da terra|swift|oxxo|am pm|br mania|minuto pao de acucar|sodexo|gas de festa|agua mineral|agua de coco|culinaria oriental|tok oriental|comida rodoviaria',
  Transporte:'uber|ubr|uber trip|99 tecnologia|99 app|99app|99 pop|99pop|99 taxi|99 taxis|99taxis*|99 corrida|99 ride|indrive|in drive|cabify|blablacar|buser|clickbus|click bus|quero passagem|outlet de passagens|passagem aerea|passagens aereas|passagem de onibus|embarca ai|flixbus|cometa|latam|gol linhas|azul linhas|voepass|sem parar|semparar|conectcar|veloe|move mais|taggy|estapar|zul digital|zona azul|autopass|bilhete unico|cartao top|sptrans|metro sp|metrorio|cptm|supervia|riocard|shell|shell box|ipiranga|petrobras|posto br|ale combustiveis|abastece ai|localiza|movida|unidas aluguel*|aluguel de carro|bike itau|tembici|ipva|detran|licenciamento|multa de transito|seguro auto|seguro do carro|lavagem de carro|lava rapido|lava jato|auto posto|auto center|auto pecas|porto seguro auto',
  Saúde:'droga raia|raia drogasil|drogasil|drogaraia|pague menos|ultrafarma|drogao|drogaria onofre|panvel|farma conde|farmaconde|nissei|drogarias venancio|extrafarma|dpsp|drogaria sao paulo|drogarias pacheco|bradesco saude|sulamerica saude|porto saude|unimed|hapvida|notredame|notre dame intermedica|amil|prevent senior|dr consulta|dasa|fleury medicina|grupo fleury|lavoisier|delboni|hermes pardini|laboratorio sabin|odontoprev|posto de saude|plano de saude|convenio medico|zenklub|vittude|smart fit|smartfit|bluefit|bodytech|bio ritmo|gympass|wellhub|totalpass|oticas carol|oticas diniz|chilli beans',
  Assinaturas:'netflix|spotify|hbo|hbo max|hbomax|disney|disney plus|disneyplus|prime video|primevideo|amazon prime|globoplay|paramount|paramount plus|apple com bill|apple bill|apple tv|apple music|icloud|google one|google storage|google workspace|google youtube*|youtube|youtube premium|youtubepremium|deezer|crunchyroll|telecine|premiere|dazn|mubi|looke|pluto tv|chatgpt|openai|chatgpt subscr*|claude ai|anthropic|gemini advanced|midjourney|canva|adobe|figma|notion|microsoft 365|office 365|microsoft*365|dropbox|github|linkedin premium|game pass|gamepass|playstation plus|ps plus|nintendo switch online|discord nitro|twitch|kindle unlimited|audible|duolingo|tinder|bumble|clube de assinatura|clube livelo|meli mais|meli plus',
  Lazer:'cinemark|cinepolis|kinoplex|moviecom|uci cinemas|playarte|ingresso com|ingressocom|ingresso*|sympla|eventim|ticketmaster|ticket360|ticket 360|blueticket|steam|steamgames*|playstation|xbox|nintendo|riot games|riotgames|roblox|epic games|epicgames|garena|free fire|blizzard|airbnb|booking|booking com|bookingcom|decolar|hurb|cvc|cvc viagens|123 milhas|maxmilhas|trivago|expedia|hoteis com|hopi hari|beto carrero|playcenter|bet365|betano|sportingbet|blaze|loterias caixa|lotericas|mega sena',
  Compras:'amazon|amazon marketplace|mercado livre|mercadolivre|mercado libre|meli|shopee|shein|aliexpress|temu|magalu|magazine luiza|americanas|casas bahia|ponto frio|pontofrio|fast shop|lojas renner|riachuelo|c a modas|cea modas|c e a modas|pernambucanas|marisa lojas|zara|nike|adidas|centauro|netshoes|decathlon|kabum|pichau|terabyte|havan|daiso|kalunga|tok stok|tokstok|tok e stok|mobly|madeiramadeira|camicado|olx|enjoei|dafiti|zattini|reserva ink|hering|arezzo|havaianas|samsung|apple store|vivara|ri happy|rihappy',
  Pets:'petz|cobasi|petlove|pet love|pet shop|petshop|pet center|produtos veterinari*|clinica veterinari*|hospital veterinari*|banho e tosa|dog hero|doghero',
  Cuidados:'boticario|o boticario|natura cosmeticos|natura|avon|sephora|quem disse berenice|ikesaki|epoca cosmeticos|beleza na web|belezanaweb|granado|mary kay|espacolaser|espaco laser|jequiti',
  Educação:'alura|udemy|coursera|hotmart|rocketseat|descomplica|estrategia concursos|wizard|ccaa|cultura inglesa|kumon|open english|cambly|uninove|unip|anhanguera|estacio de sa|universidade estacio|senac|senai|livraria cultura|livraria leitura|material escolar|curso de*|aula de*',
  Moradia:'enel|eletropaulo|cpfl|cemig|copel|celesc|energisa|equatorial|neoenergia|coelba|celpe|cosern|light servicos|light s a|light sesa|sabesp|copasa|cedae|sanepar|caesb|embasa|corsan|comgas|naturgy|ultragaz|liquigas|supergasbras|nacional gas|quintoandar|quinto andar|loft|leroy merlin|telhanorte|telha norte|c c casa|sodimac|telefonica|vivo|vivo fibra|claro|claro net|claro s a|tim s a|tim celular|tim brasil|oi fibra|oi s a|sky servicos|desktop internet|conta de luz|conta de agua|conta de gas|agua e luz|luz e agua|energia eletrica|gas de cozinha|material de construcao|materiais de construcao|materiais para construcao|taxa de condominio',
  Investimentos:'tesouro direto|xp investimentos|rico investimentos|nuinvest|nu invest|clear corretora|btg pactual|binance|mercado bitcoin|foxbit|toro investimentos|aplicacao cdb|previdencia privada',
  Tarifas:'tarifa bancaria|taxa bancaria|cesta de servicos|pacote de servicos|manutencao de conta|juros de mora|cheque especial|receita federal|simples nacional|das mei|darf|iof'
 }
 const WORDS=[
  ['Pets','pet|pets|veterinar*|racao|racoes|agropet*|agropecuari*|cachorro|gato|tosa'],
  ['Saúde','drogari*|droga|drogas|farmac*|farma|remedio*|medic*|hospital|hospitalar|clinica*|laborator*|exame*|consulta|consultorio|terapia|psicolog*|psiquiatr*|fisioterap*|nutricion*|dentista*|odonto*|ortodont*|saude|vacina*|otica|oticas|oculos|academia|crossfit|pilates|suplemento*'],
  ['Educação','curso|cursos|faculdade|universidade|colegio|creche|mensalidade escolar|livro|livros|livraria|papelaria|idiomas|apostila|vestibular'],
  ['Alimentação','almoco|jantar|janta|cafe|cafes|cafezinho|cafeteria|lanche|lanches|lanchonete|comida|comidas|refeic*|restaurante*|restaurant|culinaria|gastronom*|oriental|sushi*|temak*|yakisoba|japones*|chinesa|pizza*|pizzari*|burger*|burguer*|hamburg*|esfih*|esfirr*|pastel|pasteis|pastelaria|tapioca*|churrasc*|espet*|grill|marmit*|cozinha|cantina|bistro|boteco|bar|choperia|chopp|cervej*|adega|bebidas|padaria*|padoca|panific*|confeitaria|doceria|doces|doce|docelandia|bolo|bolos|brigadeir*|chocolat*|sorvet*|gelat*|acai|sabor|sabores|delicia*|salgadinho*|salgados|mercado|mercadinho|minimercado|supermerc*|hipermerc*|mercearia|emporio|atacad*|hortifrut*|sacolao|quitanda|acougue|carnes|feira|conveniencia|delivery|food|foods|snack*|pipoca|rotisser*|peixaria'],
  ['Transporte','gasolina|etanol|alcool combustivel|combust*|posto|taxi|onibus|metro|trem|transporte*|estacionament*|parking|pedagio*|passagem|passagens|rodoviari*|viacao|aereas|oficina|mecanic*|pneu*|borrachari*|autopecas|motoboy|frete|mototaxi'],
  ['Escola','escola*'],
  ['Cuidados','cabelo*|cabeleir*|salao|barbear*|barber*|manicure|unha|unhas|esteti*|cosmetic*|perfum*|maquiagem|massagem|depil*|sobrancelha*|spa|beleza'],
  ['Assinaturas','assinatura*|streaming|subscription'],
  ['Moradia','aluguel|condominio|energia|internet|iptu|imobiliari*|faxina|faxineira|diarista|encanador|eletricista|chaveiro|botijao|telecom*|marcenari*|vidracari*'],
  ['Lazer','cinema*|cine|teatro|museu|parque|show|shows|festa|balada|praia|viagem|viagens|turismo|hotel|hoteis|pousada|resort|hostel|boliche|jogo|jogos|games|game|karaoke|loteria*|aposta*|passeio|clube|futebol'],
  ['Compras','shopping|loja|lojas|roupa*|moda|modas|vestuario|calcado*|sapat*|tenis|boutique|joalheri*|relojoari*|bijuteri*|eletronic*|eletrodomestic*|celular|informatica|moveis|magazine|presente|presentes|brinquedo*|bazar|utilidades|variedades'],
  ['Investimentos','aplicacao|aplicacoes|investimento*|tesouro|cdb|poupanca|cripto*|bitcoin'],
  ['Tarifas','tarifa*|anuidade|juros|multa|encargos|imposto*|taxa*']
 ]
 // Marcas que o banco costuma colar em outras letras ("helphbomaxcom").
 const GLUED={hbomax:'Assinaturas',netflix:'Assinaturas',spotify:'Assinaturas',disneyplus:'Assinaturas',primevideo:'Assinaturas',youtubepremium:'Assinaturas',globoplay:'Assinaturas',crunchyroll:'Assinaturas',chatgpt:'Assinaturas',ubereats:'Alimentação',ifood:'Alimentação',uberrides:'Transporte',ubertrip:'Transporte',mercadolivre:'Compras',aliexpress:'Compras',shopee:'Compras',cinemark:'Lazer',sympla:'Lazer',playstation:'Lazer',petshop:'Pets',drogasil:'Saúde',drogaria:'Saúde',farmacia:'Saúde',restaurante:'Alimentação',lanchonete:'Alimentação',supermercado:'Alimentação',padaria:'Alimentação',pizzaria:'Alimentação',estacionamento:'Transporte',combustive:'Transporte'}
 const rx=list=>new RegExp('(?:^| )('+list.split('|').sort((a,b)=>b.length-a.length).map(w=>w.replace(/\*(?=.)/g,'\\w*').replace(/\*$/,'\\w*')).join('|')+')(?= |$)','g')
 const brands=Object.entries(BRANDS).map(([c,l])=>[c,rx(l)]),words=WORDS.map(([c,l])=>[c==='Escola'?'Educação':c,rx(l)])
 const NOISE=/\b(?:pagamento|pagto|pgto|compra|compras no|recebimento|recebid[oa]|enviad[oa]|transferencia|transf|pix|ted|doc|qr|code|debito|credito|cartao|visa|mastercard|elo|devoluc\w*|devolvid\w*|reembols\w*|estorn\w*|ltda|eireli|epp|sa|cnpj|cpf)\b/g
 // Nome limpo da loja ou pessoa: serve para comparar lançamentos do mesmo lugar.
 const key=name=>ruleKey(name).replace(NOISE,' ').replace(/\b\d{6,}\b/g,' ').replace(/\s+/g,' ').trim()
 const cache=new Map()
 function guess(name){
  // Carteiras e maquininhas não dizem o que foi comprado.
  const s=ruleKey(name).replace(/\b(?:mercado ?pago|pag ?seguro|pic ?pay|pagbank)\b/g,' ').replace(/\s+/g,' ').trim()
  if(cache.has(s))return cache.get(s)
  let best='',result=''
  // "Luz" sozinha é a conta; "Maria da Luz" é uma pessoa.
  if(/^(?:conta )?(?:de |da )?(?:luz|agua|gas)(?: (?:de |da |do )?(?:casa|apartamento|ap|escritorio|loja|mes|janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|\d+))*$/.test(s))result='Moradia'
  if(!result)for(const [c,r] of brands)for(const m of s.matchAll(r))if(m[1].length>best.length){best=m[1];result=c}
  if(!result&&/^99$/.test(key(name)))result='Transporte'
  if(!result)for(const [c,r] of words){r.lastIndex=0;if(r.test(s)){result=c;break}}
  if(!result)for(const t of s.split(' '))for(const g in GLUED)if(t.includes(g)&&g.length>best.length){best=g;result=GLUED[g]}
  if(cache.size>4000)cache.clear()
  cache.set(s,result);return result
 }
 function rule(name){
  const list=state.catRules||[];if(!list.length)return ''
  const s=ruleKey(name),k=key(name)
  const found=list.find(r=>r.k&&r.k===s)||k&&list.find(r=>r.k&&key(r.k)===k)
  return found&&categories.includes(found.c)?found.c:''
 }
 function teach(name,c){
  const k=ruleKey(name);if(!k||!categories.includes(c))return
  state.catRules=(state.catRules||[]).filter(r=>r.k!==k&&(!key(name)||key(r.k)!==key(name)));state.catRules.push({k,c})
 }
 // Quando o reconhecimento melhora, revê uma única vez o que tinha ficado sem categoria. Nunca mexe em categoria já definida.
 const VERSION=2
 function upgrade(){
  if(state.catVersion>=VERSION)return
  let n=0
  for(const x of [...(state.money||[]),...(state.bills||[])]){
   if(x.adjustment||x.income)continue
   const bill=(state.bills||[]).includes(x)
   if(bill||x.amount<0){if(x.category==='Outros'){const c=category(x.name);if(c!=='Outros'){x.category=c;n++}}}
   else if(x.category==='Outras receitas'){const c=incomeCategory(x.name);if(c!=='Outras receitas'){x.category=c;n++}}
  }
  state.catVersion=VERSION
  if(n)save()
 }
 return {guess,rule,key,teach,upgrade}
})()
function category(name){return Categorize.rule(name)||Categorize.guess(name)||'Outros'}
// Dinheiro que voltou (devolução de Pix, estorno) é reembolso, não renda nova.
function incomeCategory(name){
 const s=ruleKey(name)
 if(/\b(?:devoluc|devolvid|reembols|estorn)/.test(s))return 'Reembolso'
 if(/\b(?:salario|folha de pagamento|pro labore|holerite|adiantamento salarial|decimo terceiro)\b/.test(s))return 'Salário'
 if(/\b(?:rendimento\w*|dividendo\w*|juros sobre capital|jcp)\b/.test(s))return 'Rendimentos'
 if(/\b(?:freela|freelance|freelancer)\b/.test(s))return 'Freelance'
 if(/\b(?:venda|vendas)\b/.test(s))return 'Vendas'
 return 'Outras receitas'
}
