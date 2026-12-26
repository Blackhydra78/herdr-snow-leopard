# Dibujos propios del diseño Snow Leopard: fondo de aurora (PNG) e íconos (SVG).
import math, os, random, struct, zlib
OUT=os.path.expanduser('~/.config/herdr-app/mods/snow-leopard/img/')
W,H=1600,1000
def fondo():
    random.seed(7)
    st={}
    for _ in range(420):
        x,y=random.randrange(W),random.randrange(int(H*.8)); st[(x,y)]=random.random()**3
    cur=[(.30,.16,1.3,.2,.085,1.0,(150,70,230)),(.52,.12,1.1,1.4,.06,1.25,(235,120,235)),(.70,.18,.9,2.6,.11,.8,(90,90,235)),(.44,.22,1.7,3.7,.045,.7,(255,190,240))]
    rows=[]
    for j in range(H):
        y=j/H; r=bytearray([0])
        pre=[]
        for a,b,f,ph,w,k,c in cur:
            cx=a+b*math.sin(f*math.pi*y+ph)*(0.4+y*.8)
            v=math.exp(-((y-.62)/.42)**2)*k
            pre.append((cx,w*(.5+1.1*y),v,c))
        br,bg,bb=14+30*y,8+14*y,44+62*y
        for i in range(W):
            x=i/W; R,G,B=br,bg,bb
            for cx,w,v,c in pre:
                d=(x-cx)/w
                if -3.2<d<3.2:
                    e=math.exp(-d*d*(1.6 if d<0 else .55))*v*(.86+.14*math.sin(x*150+y*26+cx*40)*math.exp(-abs(d)))
                    R+=c[0]*e*.62; G+=c[1]*e*.62; B+=c[2]*e*.62
            s=st.get((i,j))
            if s: R+=210*s;G+=210*s;B+=230*s
            n=((i*7919+j*104729)%7-3)*.35
            r+=bytes((min(255,max(0,int(R+n))),min(255,max(0,int(G+n))),min(255,max(0,int(B+n)))))
        rows.append(bytes(r))
    ch=lambda t,d: struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
    open(OUT+'aurora.png','wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',W,H,8,2,0,0,0))+ch(b'IDAT',zlib.compress(b''.join(rows),9))+ch(b'IEND',b''))
def lg(i,*s,v=1): return f'<linearGradient id="{i}" x1="0" y1="0" x2="{0 if v else 1}" y2="{1 if v else 0}">'+''.join(f'<stop offset="{o}" stop-color="{c}"'+(f' stop-opacity="{a}"' if a is not None else '')+'/>' for o,c,a in [(t+(None,))[:3] for t in s])+'</linearGradient>'
def rg(i,*s,cx=.5,cy=.5,r=.6): return f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r="{r}">'+''.join(f'<stop offset="{o}" stop-color="{c}"'+(f' stop-opacity="{a}"' if a is not None else '')+'/>' for o,c,a in [(t+(None,))[:3] for t in s])+'</radialGradient>'
def save(n,defs,body,vb=128,ref=False):
    p=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vb} {vb}" width="{vb}" height="{vb}"><defs>'
    open(OUT+n+'.svg','w').write(p+defs+'</defs>'+body+'</svg>')
    if ref:   # reflejo del Dock: dado vuelta y desvanecido
        m=lg('rf',(0,'#fff',.42),(.45,'#fff',0))+f'<mask id="rm" maskUnits="userSpaceOnUse" x="0" y="0" width="{vb}" height="{vb}"><rect width="{vb}" height="{vb}" fill="url(#rf)"/></mask>'
        open(OUT+n+'-r.svg','w').write(p+defs+m+f'</defs><g mask="url(#rm)"><g transform="translate(0 {vb}) scale(1 -1)">{body}</g></g></svg>')
GL=lg('gl',(0,'#fff',.75),(1,'#fff',.08))
def tile(a,b,ring): return GL+lg('t',(0,a),(1,b)), f'<rect x="8" y="8" width="112" height="112" rx="25" fill="url(#t)" stroke="{ring}" stroke-width="2"/><path d="M12 33a21 21 0 0 1 21-21h62a21 21 0 0 1 21 21v24c-30 14-74 14-104 0z" fill="url(#gl)"/>'
def huella(x,y,k,f): return f'<g transform="translate({x} {y}) scale({k})" fill="{f}"><ellipse cx="0" cy="11" rx="15" ry="12.5"/><ellipse cx="-19" cy="-5" rx="6" ry="8.5" transform="rotate(-22 -19 -5)"/><ellipse cx="-7" cy="-15" rx="6.2" ry="9"/><ellipse cx="7" cy="-15" rx="6.2" ry="9"/><ellipse cx="19" cy="-5" rx="6" ry="8.5" transform="rotate(22 19 -5)"/></g>'
def iconos():
    d,b=tile('#ffffff','#c9ced6','#8d939d'); save('placa',d,b,ref=True)
    d,b=tile('#7fc4fb','#1a5fc4','#0e3f8c'); save('inicio',d,b+huella(64,68,1.75,'#fff'),ref=True)
    d,b=tile('#4a4d55','#0b0c0f','#8f949e')
    save('terminal',d,b+'<path d="M28 44l18 15-18 15" fill="none" stroke="#f4f4f4" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M54 78h24" stroke="#f4f4f4" stroke-width="7" stroke-linecap="round"/>',ref=True)
    d,b=tile('#f4f5f7','#8b919b','#5e646e')
    dientes=''.join(f'<rect x="57" y="22" width="14" height="20" rx="3" transform="rotate({a} 64 64)"/>' for a in range(0,360,45))
    save('ajustes',d+lg('g',(0,'#6d737d'),(1,'#33373e')),b+f'<g fill="url(#g)">{dientes}</g><circle cx="64" cy="64" r="28" fill="url(#g)"/><circle cx="64" cy="64" r="11" fill="#dfe2e6"/>',ref=True)
    fd=lg('a',(0,'#9ad0f5'),(1,'#4e95d6'))+lg('b',(0,'#c3e5fb'),(.5,'#86c3ef'),(1,'#5aa2de'))
    fb='<path d="M12 32a7 7 0 0 1 7-7h28l10 11h52a7 7 0 0 1 7 7v60a7 7 0 0 1-7 7H19a7 7 0 0 1-7-7z" fill="url(#a)" stroke="#2f6da8" stroke-width="2"/><path d="M12 50h104v53a7 7 0 0 1-7 7H19a7 7 0 0 1-7-7z" fill="url(#b)" stroke="#2f6da8" stroke-width="2"/><path d="M14 53h100" stroke="#fff" stroke-opacity=".7" stroke-width="2.5"/>'
    save('carpeta',fd,fb,ref=True)
    save('ventana',lg('v',(0,'#2c2f36'),(1,'#07080a'))+lg('h',(0,'#f1f1f1'),(1,'#b5b5b5')),'<rect x="10" y="22" width="108" height="86" rx="7" fill="url(#v)" stroke="#d5d8de" stroke-width="2"/><path d="M11 40V29a6 6 0 0 1 6-6h94a6 6 0 0 1 6 6v11z" fill="url(#h)"/><circle cx="21" cy="31.5" r="4" fill="#ee5a50"/><circle cx="33" cy="31.5" r="4" fill="#f5bd3c"/><circle cx="45" cy="31.5" r="4" fill="#5fc346"/>',ref=True)
    pica='<path d="M0-17C5-8 16-3 16 6c0 8-10 10-14 4 0 5 2 8 5 10h-14c3-2 5-5 5-10-4 6-14 4-14-4C-16-3-5-8 0-17z" fill="#17181c"/>'
    cor='<path d="M0 17C-5 8-16 2-16-7c0-9 12-11 16-2 4-9 16-7 16 2C16 2 5 8 0 17z" fill="#d3201a"/>'
    nai=lambda a,x,p:f'<g transform="translate({x} 66) rotate({a})"><rect x="-29" y="-42" width="58" height="84" rx="7" fill="url(#n)" stroke="#7d828b" stroke-width="2"/>{p}</g>'
    save('naipes',lg('n',(0,'#ffffff'),(1,'#d9dde3')),nai(-13,46,cor)+nai(11,80,pica),ref=True)
    for n,(c1,c2,c3,ring,g) in {'rojo':('#ffd9d2','#f0564a','#b3190f','#8c1a12','M9 9l6 6M15 9l-6 6'),'amarillo':('#fff3c9','#f6b92f','#c07c05','#93640b','M8 12h8'),'verde':('#e4ffd4','#5fc23e','#22820f','#256b17','M12 8v8M8 12h8'),'gris':('#ffffff','#d2d2d2','#a4a4a4','#8a8a8a','')}.items():
        ds=rg('c',(0,c1),(.45,c2),(1,c3),cx=.5,cy=.85,r=.95)+lg('s',(0,'#fff',.95),(1,'#fff',.1))
        cu=f'<circle cx="12" cy="12" r="10" fill="url(#c)" stroke="{ring}" stroke-width="1.4"/><ellipse cx="12" cy="7" rx="5.8" ry="3.7" fill="url(#s)"/>'
        save(n,ds,cu,24)
        if g: save(n+'-x',ds,cu+f'<path d="{g}" stroke="#3a0d08" stroke-opacity=".75" stroke-width="2" stroke-linecap="round" fill="none"/>',24)
    save('luz',rg('l',(0,'#ffffff'),(.35,'#a9e2ff'),(1,'#3aa0ff',0),r=.5),'<ellipse cx="12" cy="12" rx="12" ry="7" fill="url(#l)"/>',24)
    for n,a,b in (('globo-rojo','#ff8d80','#c8130b'),('globo-verde','#a6ea85','#2f8f17'),('globo-azul','#9ccfff','#1c65cf')):
        save(n,lg('q',(0,a),(1,b)),'<circle cx="12" cy="12" r="9.6" fill="url(#q)" stroke="#fff" stroke-width="2.4"/>',24)
    save('huella','',huella(12,13,.5,'#000'),24)
iconos(); fondo(); print(sorted(os.listdir(OUT)))
def fondo_aqua():
    rows=[]
    for j in range(H):
        y=j/H; r=bytearray([0])
        c1=.62+.10*math.sin(y*0); 
        for i in range(W):
            x=i/W
            R,G,B=28+70*(1-y),92+92*(1-y),176+62*(1-y)
            for a,b,f,p,w,k in ((.56,.17,2.1,.3,.16,.55),(.70,.13,2.6,1.5,.10,.5),(.40,.10,1.7,2.4,.07,.35)):
                d=(y-(a+b*math.sin(f*x*math.pi+p)))/w
                if d>-.12:
                    e=(1 if d>0 else 1+d/.12)*math.exp(-max(d,0)*1.5)*k
                    R+=(225-R)*e*.75;G+=(242-G)*e*.75;B+=(255-B)*e*.75
            n=((i*7919+j*104729)%7-3)*.3
            r+=bytes((min(255,max(0,int(R+n))),min(255,max(0,int(G+n))),min(255,max(0,int(B+n)))))
        rows.append(bytes(r))
    ch=lambda t,d: struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
    open(OUT+'aqua.png','wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',W,H,8,2,0,0,0))+ch(b'IDAT',zlib.compress(b''.join(rows),9))+ch(b'IEND',b''))
fondo_aqua()
for n,c in (('o1','#ff5a3c'),('o2','#ffb52e'),('o3','#4fd2ff'),('o4','#8a5bff'),('o5','#ff5fd0'),('o6','#5dff9b')):
    save(n,rg('o',(0,'#fff',.95),(.12,c,.75),(.45,c,.2),(1,c,0),r=.5),'<circle cx="64" cy="64" r="64" fill="url(#o)"/>')
