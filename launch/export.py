from pathlib import Path as P
import subprocess,base64,sys,os
from playwright.sync_api import sync_playwright
os.chdir(P(__file__).resolve().parent)
src=P('../index.html').read_text()
init=''
for var,tag in zip(['palette','paths','centers'],['const color=','const outline=','const [cx,cy]=']):
 init+='const '+var+'='+src.split(tag)[1].split('][i]')[0]+'];\n'
dest=P('../public/unyo/instagram')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu'])
 tab=browser.new_page()
 tab.on('pageerror',lambda err:print(err,flush=True))
 tab.add_script_tag(content=init+P('../unyo/film.js').read_text()+'\n;(()=>{'+P('graphic.js').read_text()+'\n'+P('reel.js').read_text()+'\nwindow.still=still;if(typeof videoFrame!=="undefined")window.videoFrame=videoFrame;})()')
 def grab(fn,v):return base64.b64decode(tab.evaluate(fn,v))
 if sys.argv[1]=='still':
  files=['01-Unyo']+['02-%02d-%s'%(j+1,s) for j,s in enumerate('Equipe Juno Vivi Nico Lume Pipa Sol Zuri Final'.split())]+['Capa-Equipe','00-Abertura','08-Pergunta','03-Capa']
  for j,f in enumerate(files[:14 if P('reel.js').stat().st_size else 13]):(dest/(f+'.jpg')).write_bytes(grab('still',j+1))
 elif sys.argv[1]=='check':
  for j,t in enumerate([.1,1.7,2.9,4,5.45,6.65,8.95,10.5,11.96,12.78,13.7,15.7,16.5,17.8,19.75]):P(f'/tmp/reel{j:02d}.jpg').write_bytes(grab('videoFrame',t))
 else:
  cmd=['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-i','score.wav','-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','2','-preset','veryfast','-crf','16','-g','30','-c:a','aac','-b:a','192k','-movflags','+faststart',str(dest/'03-Partiu-praia.mp4')]
  proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
  for n in range(600):proc.stdin.write(grab('videoFrame',n/30))
  proc.stdin.close();assert proc.wait()==0
 browser.close()
