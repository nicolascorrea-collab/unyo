from pathlib import Path
import os,json,zipfile
from html import escape
os.chdir(Path(__file__).resolve().parents[1]/'public/unyo/instagram')
cards=sorted(Path('.').glob('02-*.jpg'))
agents='Juno Vivi Nico Lume Pipa Sol Zuri'.split()
titles=['Sua vida, uma equipe.','Quem faz o quê?','Partiu praia?']
copies=['''Um app pra anotar as tarefas. Outro pra controlar os gastos. Mais um pra lembrar de beber água. E quem lembra de abrir todos eles? 👀

Conheça a Unyo. Sete assistentes pessoais em um só app, cada um com uma especialidade.

Qual parte do seu dia mais precisa de uma mãozinha?

Em breve. 💜''',
'''Pode começar com uma pergunta simples.

“Tenho prova na sexta. Me ajuda a revisar?” A Pipa entra em cena. “Como eu junto R$ 1.200 em quatro meses?” É com o Nico.

Deslize pra conhecer os sete assistentes da Unyo. Se ficar em dúvida, comece pelo Juno. Ele reúne a equipe. A Zuri, de negócios, faz parte do plano Premium.

Quem você chamaria primeiro?''',
'''A viagem começa bem antes da mala. ☀️

Faltam quatro meses pra ir à praia e a meta é juntar R$ 1.200. O Juno reúne a equipe, o Nico divide a meta em R$ 300 por mês, o Lume sugere um dia pra guardar o dinheiro e o Sol já sabe o que fazer por lá sem gastar.

Manda pra quem iria com você. 🌊

Essa é uma prévia da Unyo. Em breve, no seu celular.''']
descs=['A marca Unyo sobre fundo lilás com o Juno, a Vivi, o Nico, o Lume, a Pipa, o Sol e a Zuri. Sua vida, uma equipe.',
'Quem faz o quê? Conheça os assistentes da Unyo.','Juno, coordenação. Quero viajar em julho. Quem pode me ajudar?', 'Vivi, saúde e bem-estar. Só tenho 15 minutos. Como posso me mexer?', 'Nico, finanças. Quero juntar R$ 1.200 em 4 meses. E agora?', 'Lume, produtividade. Tenho 8 tarefas pra hoje. Por onde eu começo?', 'Pipa, estudos. Tenho prova na sexta. Me ajuda a revisar?', 'Sol, lazer. Quero sair sem gastar. Alguma ideia pra hoje?', 'Zuri, negócios no plano Premium. Como testar minha ideia antes de investir?', 'Os sete assistentes reunidos. Quem você chamaria primeiro? Conta nos comentários.', 'Partiu praia? O Sol aparece entre ondas azuis. Juno, Nico, Lume e Sol ajudam a planejar uma viagem.']
guide='''UNYO  /  ESTREIA NO INSTAGRAM

DIA 1  •  IMAGEM
Publique 01-Unyo.jpg inteiro, em 4:5, sem recortar. Use a primeira legenda.

DIA 3  •  CARROSSEL
Selecione as nove imagens pela ordem numérica, de 02-01 a 02-09, no mesmo post. Use 4:5 em todas. Compartilhe o post nos Stories e apresente a equipe.

DIA 5  •  REEL
Publique 03-Partiu-praia.mp4 como Reel. Em “Editar capa”, selecione 03-Capa.jpg na galeria. Confira o recorte central e deixe o Reel aparecer no perfil. O vídeo já tem trilha e não tem narração.

DESTAQUE  •  EQUIPE
Use Capa-Equipe.jpg como capa, centralizando o Juno no círculo. Publique o Story 00, os sete vídeos de 20 s, um de cada vez em ordem, e o Story 08. No espaço livre da arte final, adicione o adesivo de perguntas com “Escreva um nome”. A interação vale enquanto o Story estiver ativo. Salve a sequência no mesmo Destaque, com o nome Equipe.
Quando houver mais exemplos, crie novos Destaques por assunto, como Rotina e Finanças.

'''
guide+='\n\n'.join(f'0{j+1}  /  {h.upper()}\n\n{v}' for j,(h,v) in enumerate(zip(titles,copies)))
guide+='\n\n\nDESCRIÇÕES PARA ACESSIBILIDADE\n\n'+'\n\n'.join(f'{f}  /  {a}' for f,a in zip(['01-Unyo']+[q.stem for q in cards]+['03-Partiu-praia'],descs))
Path('Guia-e-legendas.txt').write_text(guide)
with zipfile.ZipFile('02-Carrossel.zip','w') as z:
 for p in cards:z.write(p)
with zipfile.ZipFile('Unyo-Instagram.zip','w') as z:
 z.write('Guia-e-legendas.txt')
 z.write('01-Unyo.jpg','01-Imagem/01-Unyo.jpg')
 for p in cards:z.write(p,'02-Carrossel/'+p.name)
 for a in ['03-Partiu-praia.mp4','03-Capa.jpg']:z.write(a,'03-Reel/'+a)
 for q in ['Capa-Equipe.jpg','00-Abertura.jpg','08-Pergunta.jpg']:z.write(q,'Destaque-Equipe/'+q)
 for j,n in enumerate(agents):z.write('../'+n+'.mp4',f'Destaque-Equipe/0{j+1}-{n}.mp4')
with zipfile.ZipFile('Unyo-Instagram.zip') as z:assert len(z.namelist())==23 and not z.testzip()
html=Path('../../../launch/page.html').read_text()
html=html.replace('CAPS',json.dumps(copies,ensure_ascii=False)).replace('CARDS',json.dumps([p.name for p in cards])).replace('ALTS',json.dumps(descs,ensure_ascii=False))
Path('index.html').write_text(html)
print('Kit validado',Path('Unyo-Instagram.zip').stat().st_size)
