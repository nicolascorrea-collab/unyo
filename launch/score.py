"""Original audio score, 96 BPM. Plucked chords, soft percussion and animation cues."""
import numpy as np
from scipy.signal import butter,sosfilt
from pathlib import Path
from scipy.io.wavfile import write
sr=48000; n=sr*20
mix=np.zeros((n,2))
rng=np.random.default_rng(28)
pi=np.pi; tau=2*pi
def ts(d):return np.arange(round(sr*d))/sr
def freq(midi):return 440*2**((midi-69)/12)
def noise(t,low,hi):return sosfilt(butter(2,[low,hi],btype='bandpass',fs=sr,output='sos'),rng.standard_normal(len(t)))
def put(start,y,vol,pan=0):
 a=round(sr*start);b=min(n,a+len(y));offset=max(0,-a)
 if b<=max(0,a):return
 amp=np.sqrt([1-pan,1+pan])*vol
 mix[max(a,0):b]+=np.outer(y[offset:b-a],amp)
def pluck(time,m,vol=.1,d=.65,pan=0,metal=.3):
 t=ts(d);p=tau*freq(m)*t
 y=np.sin(p+metal*np.sin(2.003*p)*np.exp(-21*t))+.25*np.sin(p*2.005)*np.exp(-12*t)+.13*np.sin(3*p)*np.exp(-23*t)
 y*=np.exp(-6*t/d)*(1-np.exp(-980*t))*(1-t/d)
 put(time,y,vol,pan)
 put(time+.375,y,.145*vol,-pan)
 put(time+.75,y,.061*vol,pan)
def pad(time,notes,d,g):
 t=ts(d);env=np.minimum(1,t/.073)*np.minimum(1,(d-t)/.35)*np.exp(-t*.49)
 for j,m in enumerate(notes):
  p=tau*freq(m)*t
  put(time,np.sin(p+.33*np.sin(2*p)) * env,g,.48*(-1)**j)
  put(time,(np.sin(.997*p)+.4*np.sin(2.004*p))*env,.55*g,-.48*(-1)**j)
def bass(time,m,d=.34,vol=.19):
 t=ts(d);p=tau*freq(m)*(t+.002*(1-np.exp(-55*t)))
 env=(1-np.exp(-280*t))*np.minimum(1,(d-t)*14)*np.exp(-t*2.5)
 put(time,(np.sin(p)+.47*np.sin(2*p)+.2*np.sin(3*p))*env,vol)
def kick(time,v):
 t=ts(.4)
 p=tau*(49*t+2.68*(1-np.exp(-51*t)))
 z=np.tanh(1.45*np.sin(p))*np.exp(-15*t)+noise(t,1800,7500)*np.exp(-300*t)*.18
 put(time,z,v)
def hat(time,vol,d=.09,pan=-.3):
 t=ts(d)
 put(time,noise(t,6800,14800)*np.exp(-7*t/d),vol,pan)
def snap(time,v):
 for i in range(3):
  t=ts(.15)
  y=(noise(t,1050,4800)+np.sin(tau*t*427)*.23)*np.exp(-t*(50+10*i))
  put(time+i*.009,y,v*.56,-.25+i*.25)
 t=ts(.21);put(time,noise(t,700,8500)*np.exp(-t*30),v*.32,.1)
def click(time,v=.06):
 t=ts(.06);y=noise(t,2500,9200)*np.exp(-210*t)+.35*np.sin(tau*rng.uniform(780,1750)*t)*np.exp(-155*t)
 put(time,y,v,rng.uniform(-.4,.4))
def pop(time,m=64,vol=.17):
 t=ts(.24);p=tau*freq(m)*(t-.012*(1-np.exp(-52*t)))
 put(time,(np.sin(p)+.32*np.sin(p*2))*np.exp(-29*t),vol)
def whoosh(time,d=.55):
 t=ts(d);v=t/d
 for j in range(3):
  env=np.exp(-((v-.4-.115*j)/.19)**2)
  put(time-.52*d,env*noise(t,245*2**j,1210*2**j),.113,(j-1)*.6)
# 24 measures of 4/4, 96 BPM
beat=.625
def glass(a,m,d,g,pan=0):
 t=ts(d);p=tau*t*freq(m)
 y=np.sin(p+.19*np.sin(2*p))+.28*np.sin(2.002*p)*np.exp(-6*t)+.093*np.sin(3.996*p)
 env=(1-np.exp(-105*t))*np.exp(-t*4.72/d)*(1-t/d)
 put(a,y*env,g,pan);put(a+.46875,y*env,g*.203,-pan)
def velvet(a,ns,d,g):
 t=ts(d)
 env=np.minimum(1,t/.62)**1.4*np.minimum(1,(d-t)/1.19)
 env*=.77+.23*np.cos(2*np.pi*t/2.5)
 for j,m in enumerate(ns):
  p=t*tau*freq(m)
  for h in [-1,1]:
   phase=p*(1+.0022*h)+.22*np.sin(2.27*t+j)
   put(a,env*(np.sin(phase)+.196*np.sin(phase*2)+.066*np.sin(phase*3)),g,.61*h)
def down(a,m,d,g):
 t=ts(d);p=t*tau*freq(m)
 env=(1-np.exp(-24*t))*np.minimum(1,(d-t)/.26)*np.exp(-t*1.9/d)
 put(a,(np.sin(p)+.23*np.sin(p*2)+.13*np.sin(p*3))*env,g)
def rise(a,d,amp=.12):
 t=ts(d)
 for j in range(4):
  env=np.exp(-((t/d-.63-j*.053)/.167)**2)*np.minimum(1,(d-t)/.18)
  put(a-.76*d,env*noise(t,149*2**j,514*2**j),amp,(j-1.5)*.39)
def pulse(a,m):
 t=ts(.25)
 y=np.sin(freq(m)*tau*t+.6*np.sin(freq(m)*tau*2*t))*np.exp(-19*t)*(1-np.exp(-700*t))
 put(a,y,.138);put(a+.31,y,.025)
# A four-note electric piano theme develops into a wider synth arrangement.
import subprocess
def keys(at,m,d,vol,pan):
 t=ts(d)
 p=tau*t*freq(m)
 y=(np.sin(p+.6*np.sin(p*2.005)*np.exp(-6*t))+
    .14*np.sin(3.999*p)*np.exp(-11*t)+.19*np.sin(p*1.003))
 env=(1-np.exp(-t*135))*np.exp(-3.6*t/d)*np.minimum(1,(d-t)*8)
 put(at,y*env,vol,pan);put(at+.3125,y*env,.127*vol,-pan)
def chime(at,notes,vol=.065):
 for i,m in enumerate(notes):glass(at+i*.089,m,1.26,vol,(i-1)*.36)
# Instrumental for the beach film
for j,(root,triad) in enumerate([(38,[54,57,61,64]),(37,[52,57,61,64]),(35,[50,54,57,61]),(33,[52,56,59,61]),(31,[50,54,57,59]),(35,[50,54,57,61]),(33,[52,57,59,64]),(38,[50,54,57,64])]):
 a=j*2.5
 pad(a,triad,2.77,.037)
 down(a,root,2.35,.118)
 for k in range(4):
  b=a+.625*k
  if j==7 and k>0:continue
  if k in (0,2):kick(b,.25)
  elif j not in (1,7):snap(b,.093)
  if j not in (7,1):
   hat(b+.31,.054,.124,.25)
   if k in [1,2]:hat(b+.48,.029,.09,-.38)
   bass(b+.42,root+12,.19,.096)
  for h,m in enumerate(triad[:3]):keys(b+h*.026,m,.86,.058,(h-1)*.28)
  if j not in (1,2):
   seq=[[1,2,3,1],[0,3,2,1],[1,0,1,3],[2,1,0,1]][j%4]
   pluck(b+.315,triad[seq[k]]+12,.088,.942,.19)
for at in [2.34,5.91,9.56,12.72,16.4]:rise(at,.55,.078)
for at,m in [(2.51,69),(3.15,73),(4.48,76),(10.27,66),(10.92,71),(13.94,69),(17.61,74)]:pop(at,m,.165)
for j in range(4):glass(6.98+j*.45,[62,66,69,73][j],1.44,.145,.16*j-.29)
for at in [.34,6.14,9.83,13.06,16.71]:
 for i in range(7):click(at+i*.056,.065)
for j in range(7):pop(16.92+j*.075,[57,61,64,69,71,73,76][j],.058)
chime(17.62,[62,69,76],.128)
for at in [0,12.9]:
 z=ts(3.57)
 put(at,noise(z,470,2450)*np.sin(pi*z/3.57)**2,.018,.27)
mix*=np.minimum(1,np.arange(n)[::-1,None]/35000)
write('launch/score.wav',sr,(.91*np.tanh(1.84*mix)*32767).astype('<i2'))
