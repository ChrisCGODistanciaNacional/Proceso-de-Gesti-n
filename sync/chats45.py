# chats45.py v1 (28/12/2026) · base de «💬 CHATS 4-5⭐». Uso: python3 -I chats45.py hist.json chattigo.json genesys.json asesores.json base.json salida.xlsx
import json,re,sys,unicodedata,datetime as D,openpyxl
def V(p):
    j=json.load(open(p,encoding='utf-8')); j=j.get('content',j); return j.get('values',[])
nz=lambda s:' '.join(re.sub(r'[^A-Z ]',' ',unicodedata.normalize('NFD',str(s or '')).encode('ascii','ignore').decode().upper()).split())
def dt(s):
    for f in('%d/%m/%Y %H:%M:%S','%d/%m/%Y %H:%M','%d/%m/%Y','%Y-%m-%d %H:%M:%S','%Y-%m-%d %H:%M'):
        try: return D.datetime.strptime(str(s).strip(),f)
        except ValueError: pass
cel=lambda s:(lambda d:d[-9:] if re.fullmatch(r'(51)?9\d{8}',d) else '')(re.sub(r'\D','',str(s or '')))
NO=re.compile(r'^NO UT|CAMBIO (A|DE) MODALIDAD|MATRICULAD|MATR\.? ?OTRA UNI|CIERRE DE PERIODO|REINCORPORA|ALUMNO ACTUAL|REGISTRADO POR ERROR|TIRA ?TEL|DO NOT CALL|ASIST\w* (AL? )?EVENTO'); SI=re.compile(r'^NO UT.*(MODALIDAD NO SATISFACE|DATOS INCORRECTOS|SELECCION PREVIA|SIN COBERTURA)')
H=json.load(open(sys.argv[1],encoding='utf-8')); T=H['t']; C=V(sys.argv[2]); G=V(sys.argv[3]); A=V(sys.argv[4]); B=V(sys.argv[5])
crm=[r[0] for r in A if r and r[0]]; gen=[r[1] if len(r)>1 else '' for r in A if r and r[0]]
def quien(n):
    t=set(nz(n).split()); b=max(range(len(crm)),key=lambda i:max(len(t&set(nz(crm[i]).split())),len(t&set(nz(gen[i]).split()))))
    return crm[b] if max(len(t&set(nz(crm[b]).split())),len(t&set(nz(gen[b]).split())))>=min(3,len(t)) and len(t)>1 else None
h=[nz(x) for x in C[0]]; iC,iT,iP=h.index('ID CHAT'),h.index('ID'),h.index('TIPIFICACION CHAT'); TEL={}; TIP={}
for r in C[1:]:
    r=r+['']*40
    if cel(r[iT]): TEL[str(r[iC]).strip()]=cel(r[iT])
    TIP[str(r[iC]).strip()]=r[iP]
# base actual: A estrellas · B asesor · C celular · D fecha · E tipificación · F respuestas · G llamadas con asesor · H más larga (min) · I llamadas contadas hasta · J id chat
base={}
for r in B:
    r=list(r)+['']*(10-len(r)); k=cel(r[2])
    if k: base[k]=[r[0],r[1],k,dt(r[3]),r[4],int(float(r[5] or 0)),int(float(r[6] or 0)),r[7],dt(r[8]),str(r[9]).strip()]
n0=len(base); hoy=max(v['d'][:10] for v in T.values()); desde=(D.date.fromisoformat(hoy)-D.timedelta(days=15)).isoformat(); nuevos=act=sintel=0
G2={}
for r in G[1:]:
    r=r+['']*10; t=dt(r[2]); k=cel(r[8]); u=nz(r[0])
    if t and k and u and 'CHRISTOPHER' not in u: G2.setdefault(k,[]).append((t,min(90,int(float(r[3] or 0)/60000)) if nz(r[4])=='SALIENTE' else 0))   # la devolución de llamada trae la espera en cola: no cuenta como minutos
for k,v in sorted(T.items(),key=lambda x:x[1]['d']):
    if v['d'][:10]<desde or not v['o'] or v.get('sr') in('TRANSF','TAF') or v.get('r',v['i'])<6: continue
    ch=k.split('|')[0]; tip=v.get('tp') or TIP.get(ch) or 'Sin tipificar'; tn=nz(tip).replace('UTI ','UT ')
    if NO.search(re.sub(r'[^A-Z. ]',' ',tn)) and not SI.search(tn): continue
    a=quien(v['a'])
    if not a: continue
    p=TEL.get(ch)
    if not p:
        p=next((q for q,b in base.items() if b[9]==ch),None)
        if not p: sintel+=v['d'][:10]>=(D.date.fromisoformat(hoy)-D.timedelta(days=1)).isoformat(); continue
    r=v.get('r',v['i']); t0=dt(v['d']); b=base.get(p)
    if b and b[3] and (b[3].date()>t0.date() or (b[3].date()==t0.date() and b[9] not in('',ch))): continue
    es='⭐ 5' if r>=10 else '⭐ 4'
    if b and b[3].date()==t0.date():
        b[9]=ch
        if (b[0],b[4],b[5])!=(es,tip,r): b[0],b[4],b[5]=es,tip,r; act+=1
        continue
    if b: act+=1
    else: nuevos+=1
    base[p]=[es,a,p,t0,tip,r,0,'',t0.replace(hour=0,minute=0),ch]
fg=max((x[0] for L in G2.values() for x in L),default=None)
for p,b in base.items():
    ini=b[8] or b[3]
    for t,m in G2.get(p,[]):
        if t>ini and t.date()>=b[3].date(): b[6]+=1; b[7]=max(int(float(b[7] or 0)),m)
    if fg and fg>ini: b[8]=fg
w=openpyxl.Workbook(); s=w.active; s.title='TMPC45'
for b in sorted(base.values(),key=lambda b:(nz(b[1]),-b[3].timestamp())): s.append([b[0],b[1],int('51'+b[2]),b[3].replace(hour=0,minute=0),b[4],b[5],b[6],(int(float(b[7])) if b[7]!='' else None),b[8],int(b[9]) if b[9] else None])
w.save(sys.argv[6]); print('filas',len(base),'| antes',n0,'| nuevos',nuevos,'| actualizados',act,'| sin celular todavía',sintel,'| historial',H.get('upd'),'| Genesys hasta',fg)
if len(base)<n0 or not B: sys.exit('ALTO: la base saldría más chica; no pegar')
