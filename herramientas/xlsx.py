"""Lector mínimo de archivos .xlsx (solo biblioteca estándar). Devuelve {hoja: [filas]}."""
import zipfile, re, sys
import xml.etree.ElementTree as ET
NS={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
def col(ref):
    n=0
    for ch in re.match(r'[A-Z]+',ref).group(): n=n*26+ord(ch)-64
    return n-1
def leer(ruta):
    z=zipfile.ZipFile(ruta)
    ss=[]
    if 'xl/sharedStrings.xml' in z.namelist():
        for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si',NS):
            ss.append(''.join(t.text or '' for t in si.iter('{%s}t'%NS['m'])))
    wb=ET.fromstring(z.read('xl/workbook.xml'))
    rels=ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
    tgt={r.get('Id'):r.get('Target') for r in rels}
    hojas={}
    for s in wb.find('m:sheets',NS):
        t=tgt[s.get('{%s}id'%NS['r'])].lstrip('/')
        if not t.startswith('xl/'): t='xl/'+t
        filas=[]
        for row in ET.fromstring(z.read(t)).iter('{%s}row'%NS['m']):
            f={}
            for c in row.findall('m:c',NS):
                v=c.find('m:v',NS); typ=c.get('t')
                if typ=='inlineStr': val=''.join(x.text or '' for x in c.iter('{%s}t'%NS['m']))
                elif v is None: continue
                elif typ=='s': val=ss[int(v.text)]
                else: val=v.text
                f[col(c.get('r'))]=val
            if f: filas.append([f.get(i,'') for i in range(max(f)+1)])
        hojas[s.get('name')]=filas
    return hojas
