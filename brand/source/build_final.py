#!/usr/bin/env python3
import os,sys,json,shutil
ROOT=os.path.expanduser('~/workspace/babavanga-final')
sys.path.insert(0,'/tmp/bvtools'); sys.path.insert(0,ROOT); sys.path.insert(0,os.path.expanduser('~/workspace/babavanga-logopack'))
import cairosvg
from PIL import Image
from mark import mark, INK, MIST, CORAL, PAPER, CREAM
from build_pack import wordmark, text_path, text_width, svg_doc, GREY

for d in ['svg','png','web','social','print']:
    os.makedirs(os.path.join(ROOT,d),exist_ok=True)

def save(name,svg,w,h,png_widths=(2400,1200,600)):
    open(os.path.join(ROOT,'svg',name+'.svg'),'w').write(svg)
    for tw in png_widths:
        cairosvg.svg2png(bytestring=svg.encode(),write_to=os.path.join(ROOT,'png',f'{name}-{tw}w.png'),
                         output_width=tw,output_height=round(tw*h/w))
    return svg,w,h

# mark alone (1200x760)
save('mark',svg_doc(1200,760,mark()),1200,760)
save('mark-on-paper',svg_doc(1200,760,mark(),bg=PAPER),1200,760)
save('mark-dark',svg_doc(1200,760,mark(ink=CREAM,fill=INK),bg=INK),1200,760)
save('mark-mono-black',svg_doc(1200,760,mark(ink='#111111',mist='#111111',coral='#111111',fill='none')),1200,760)
save('mark-mono-white',svg_doc(1200,760,mark(ink='#FFFFFF',mist='#FFFFFF',coral='#FFFFFF',fill='none')),1200,760)

def horizontal(dark=False,en=False):
    s=0.60; mw,mh=1200*s,760*s; tx=mw+30; size=132
    _,ww=wordmark(0,0,size,INK)
    tag='STATISTICS · FORECASTS' if en else 'СТАТИСТИКА · ПРОГНОЗИ'
    tw=text_width(tag,'sans_bold',37,tracking=12)
    W=int(tx+max(ww,tw)+30); H=int(mh+30)
    main=CREAM if dark else INK; tagc='#B9C9D6' if dark else GREY
    wm,_=wordmark(tx,H/2+2,size,main,CORAL)
    tg,_=text_path(tag,'sans_bold',37,tx+4,H/2+82,tagc,tracking=12)
    m=mark(0,15,s,ink=CREAM if dark else INK,fill=INK if dark else PAPER)
    return svg_doc(W,H,m+wm+tg,bg=INK if dark else PAPER),W,H

def stacked(dark=False):
    s=0.78; mw,mh=1200*s,760*s; W=1200; H=int(mh+300)
    main=CREAM if dark else INK; tagc='#B9C9D6' if dark else GREY
    wm,_=wordmark(W/2,mh+130,126,main,CORAL,anchor='middle')
    tg,_=text_path('СТАТИСТИКА · ПРОГНОЗИ','sans_bold',36,W/2,mh+208,tagc,tracking=12,anchor='middle')
    m=mark((W-mw)/2,10,s,ink=CREAM if dark else INK,fill=INK if dark else PAPER)
    return svg_doc(W,H,m+wm+tg,bg=INK if dark else PAPER),W,H

for name,args in [('logo-horizontal-light',horizontal()),('logo-horizontal-dark',horizontal(True)),
                  ('logo-horizontal-light-en',horizontal(False,True)),
                  ('logo-stacked-light',stacked()),('logo-stacked-dark',stacked(True))]:
    save(name,*args)

# wordmark only
for name,main in [('wordmark-light',INK),('wordmark-dark',CREAM)]:
    wm,ww=wordmark(10,140,138,main,CORAL)
    save(name,svg_doc(int(ww+20),180,wm),int(ww+20),180)

# icon: mark centred in rounded tile
def icon(dark=False):
    bg=INK if dark else PAPER
    s=0.40; mw,mh=480,304
    body=f'<rect width="512" height="512" rx="112" fill="{bg}"/>'+mark((512-mw)/2,(512-mh)/2,s,ink=CREAM if dark else INK,fill=bg)
    return svg_doc(512,512,body),512,512

for name,dark in [('icon-paper',False),('icon-ink',True)]:
    svg,w,h=icon(dark)
    open(os.path.join(ROOT,'svg',name+'.svg'),'w').write(svg)
    for sz in [1024,512,256]:
        cairosvg.svg2png(bytestring=svg.encode(),write_to=os.path.join(ROOT,'png',f'{name}-{sz}.png'),output_width=sz,output_height=sz)

# web
svg,_,_=icon(True)
open(os.path.join(ROOT,'web','favicon.svg'),'w').write(svg)
for sz,name in [(16,'favicon-16x16.png'),(32,'favicon-32x32.png'),(48,'favicon-48x48.png'),
                (180,'apple-touch-icon.png'),(192,'android-chrome-192x192.png'),(512,'android-chrome-512x512.png')]:
    cairosvg.svg2png(bytestring=svg.encode(),write_to=os.path.join(ROOT,'web',name),output_width=sz,output_height=sz)
Image.open(os.path.join(ROOT,'web','favicon-48x48.png')).save(os.path.join(ROOT,'web','favicon.ico'),sizes=[(16,16),(32,32),(48,48)])
# maskable full-bleed
body=f'<rect width="512" height="512" fill="{INK}"/>'+mark(56,112,0.333,ink=CREAM,fill=INK)
cairosvg.svg2png(bytestring=svg_doc(512,512,body).encode(),write_to=os.path.join(ROOT,'web','maskable-512x512.png'),output_width=512,output_height=512)

def banner(w,h,name,word=100):
    s=(h*0.72)/760; mw=1200*s; tx=mw+70
    _,ww=wordmark(0,0,word,CREAM)
    tw=text_width('СТАТИСТИКА · ПРОГНОЗИ','sans_bold',max(24,int(word*0.3)),tracking=10)
    need=max(ww,tw)
    if tx+need>w-48: word=int(word*(w-48-tx)/need)
    wm,_=wordmark(tx,h/2+6,word,CREAM,CORAL)
    tg,_=text_path('СТАТИСТИКА · ПРОГНОЗИ','sans_bold',max(22,int(word*0.26)),tx+4,h/2+word*0.78,'#B9C9D6',tracking=5)
    sub,_=text_path('Данните на НСИ, разказани ясно.','sans_medium',max(24,int(word*0.34)),tx+4,h/2+word*1.34,'#E7EDF2') if h>=500 else ('',0)
    body=mark(30,(h-760*s)/2,s,ink=CREAM,fill=INK)+wm+tg+sub
    svg=svg_doc(w,h,body,bg=INK)
    open(os.path.join(ROOT,'social',name+'.svg'),'w').write(svg)
    cairosvg.svg2png(bytestring=svg.encode(),write_to=os.path.join(ROOT,'social',name+'.png'),output_width=w,output_height=h)

banner(1200,630,'og-image-1200x630',96)
shutil.copy(os.path.join(ROOT,'social','og-image-1200x630.png'),os.path.join(ROOT,'web','og-image.png'))
banner(1640,924,'facebook-cover-1640x924',120)
banner(1500,500,'x-header-1500x500',86)
banner(1584,396,'linkedin-cover-1584x396',78)
shutil.copy(os.path.join(ROOT,'png','icon-ink-1024.png'),os.path.join(ROOT,'social','profile-1024x1024.png'))

for name in ['logo-horizontal-light','logo-horizontal-dark','mark-on-paper']:
    cairosvg.svg2pdf(url=os.path.join(ROOT,'svg',name+'.svg'),write_to=os.path.join(ROOT,'print',name+'.pdf'))

tokens={'color':{'ink':INK,'mist':MIST,'coral':CORAL,'paper':PAPER,'cream':CREAM,'grey':GREY},
 'rule':'ink line = measured data, coral dots = forecast; the scarf is a hint, never the accent',
 'font':{'wordmark':'Noto Sans Display, outlined in SVG','ui':'Inter or Noto Sans','numbers':'tabular figures'}}
open(os.path.join(ROOT,'brand-tokens.json'),'w').write(json.dumps(tokens,indent=2,ensure_ascii=False))
open(os.path.join(ROOT,'brand-tokens.css'),'w').write(':root{\n'+''.join(f'  --bv-{k}:{v};\n' for k,v in tokens['color'].items())+'}\n')
open(os.path.join(ROOT,'web','head-snippet.html'),'w').write(
 '<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n'
 '<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">\n'
 '<meta name="theme-color" content="#14263C">\n<meta property="og:image" content="/og-image.png">\n'
 '<meta name="twitter:card" content="summary_large_image">\n')
manifest={"name":"babavanga","short_name":"babavanga","icons":[
 {"src":"/android-chrome-192x192.png","sizes":"192x192","type":"image/png"},
 {"src":"/android-chrome-512x512.png","sizes":"512x512","type":"image/png"},
 {"src":"/maskable-512x512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}],
 "theme_color":"#14263C","background_color":"#F6F1E7","display":"standalone"}
open(os.path.join(ROOT,'web','site.webmanifest'),'w').write(json.dumps(manifest,indent=2))
print('final pack built')
