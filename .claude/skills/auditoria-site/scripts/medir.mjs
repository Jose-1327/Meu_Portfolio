// Mede o site em várias larguras de tela num Edge/Chrome headless.
// Trabalha numa CÓPIA do site em um diretório temporário: o projeto não é tocado.
//
// Uso: node medir.mjs <pasta-do-site> [larguras...]
//   padrão de larguras: 320 375 414 768 1280
// Saída: JSON no stdout com, por largura:
//   overflow horizontal, textos com contraste abaixo do WCAG AA, alvos de toque
//   pequenos, fontes < 12px e textos cortados. Também gera prints em <tmp>/shots
//   (375px e 1280px, fatiados) e informa o caminho em "prints".
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const site = path.resolve(process.argv[2] || '.');
const argW = process.argv.slice(3).map(Number).filter(Boolean);
const WIDTHS = argW.length ? argW : [320, 375, 414, 768, 1280];

const BROWSER = [
    process.env.BROWSER_BIN,
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find(p => p && fs.existsSync(p));
if (!BROWSER) throw new Error('Edge/Chrome não encontrado; defina BROWSER_BIN');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'auditoria-'));
const copy = path.join(tmp, 'site');
fs.cpSync(site, copy, {
    recursive: true,
    filter: s => !/[\\/](\.git|\.vercel|\.claude|node_modules)([\\/]|$)/.test(s) && !/^\.env/.test(path.basename(s)),
});

// Revela os blocos .reveal (normalmente aparecem com o scroll) e desliga o scroll suave
const FORCE = '<style>.reveal,.js .reveal{opacity:1!important;transform:none!important;transition:none!important}html{scroll-behavior:auto!important}</style>';

const PROBE = `<script>(function(){
function parse(s){var m=s&&s.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;var p=m[1].split(/[ ,\\/]+/).filter(Boolean).map(parseFloat);return [p[0],p[1],p[2],p.length>3?p[3]:1];}
function blend(t,b){var a=t[3];return [t[0]*a+b[0]*(1-a),t[1]*a+b[1]*(1-a),t[2]*a+b[2]*(1-a),1];}
function lum(c){return [0,1,2].reduce(function(s,i){var v=c[i]/255;v=v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);return s+v*[0.2126,0.7152,0.0722][i];},0);}
function ratio(a,b){var x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);}
function sel(el){var s=el.tagName.toLowerCase();if(el.id)return s+'#'+el.id;var c=(el.getAttribute('class')||'').trim().split(/\\s+/).filter(Boolean).slice(0,2);if(c.length)s+='.'+c.join('.');var p=el.parentElement;if(p&&p!==document.body){var ps=p.tagName.toLowerCase()+((p.getAttribute('class')||'').trim()?'.'+p.getAttribute('class').trim().split(/\\s+/)[0]:'');s=ps+' > '+s;}return s;}
function visible(el){var r=el.getBoundingClientRect();if(r.width<1||r.height<1)return false;var cs=getComputedStyle(el);return cs.visibility!=='hidden'&&cs.display!=='none'&&parseFloat(cs.opacity)>0.05;}
function avg(cs){var a=[0,0,0,0];cs.forEach(function(c){for(var i=0;i<4;i++)a[i]+=c[i]/cs.length;});return a;}
function layers(bi){return (bi.match(/(?:repeating-)?(?:linear|radial|conic)-gradient\\((?:[^()]|\\([^()]*\\))*\\)/g)||[]).map(function(g){var cs=[];(g.match(/rgba?\\([^)]+\\)/g)||[]).forEach(function(x){var c=parse(x);if(c)cs.push(c);});return cs.length?avg(cs):null;}).filter(Boolean);}
function bgOf(el){var chain=[],n=el,img=false;while(n&&n.nodeType===1){chain.push(n);n=n.parentElement;}var base=[255,255,255,1];chain.reverse().forEach(function(e){var cs=getComputedStyle(e),root=e===document.body||e===document.documentElement;var c=parse(cs.backgroundColor);if(c&&c[3]>0)base=blend(c,base);if(cs.backgroundImage&&cs.backgroundImage!=='none'){layers(cs.backgroundImage).reverse().forEach(function(g){if(g[3]>0)base=blend(g,base);});if(!root)img=true;}});return {c:base,img:img};}
function ownText(el){var t='';el.childNodes.forEach(function(n){if(n.nodeType===3)t+=n.nodeValue;});return t.replace(/\\s+/g,' ').trim();}
function hex(c){return '#'+c.slice(0,3).map(function(v){return Math.round(v).toString(16).padStart(2,'0');}).join('');}
function run(){
 var W=innerWidth,out={largura:W,alturaPagina:document.documentElement.scrollHeight,overflowHorizontal:document.documentElement.scrollWidth>W+1?document.documentElement.scrollWidth:false,
  contraste:[],alvosToque:[],fontesPequenas:[],textoCortado:[],vazandoTela:[]};
 var seen={};
 document.querySelectorAll('body *').forEach(function(el){
  if(el.closest('script,style,noscript,[aria-hidden="true"]'))return;
  var t=ownText(el);if(!t||!visible(el))return;
  var cs=getComputedStyle(el),isSvg=el instanceof SVGElement;
  var fg=parse(isSvg?cs.fill:cs.color);if(!fg)return;
  var b=bgOf(el),fgc=blend(fg,b.c),r=ratio(fgc,b.c);
  var size=parseFloat(cs.fontSize),bold=parseInt(cs.fontWeight,10)>=700;
  if(isSvg){var ctm=el.getScreenCTM&&el.getScreenCTM();if(ctm)size=size*ctm.a;}
  var large=size>=24||(size>=18.66&&bold),min=large?3:4.5;
  var key=sel(el)+'|'+t.slice(0,30);if(seen[key])return;seen[key]=1;
  if(r<min)out.contraste.push({el:sel(el),texto:t.slice(0,40),cor:hex(fgc),fundo:hex(b.c),razao:+r.toFixed(2),minimo:min,fonte:+size.toFixed(1),fundoComImagemOuGradiente:b.img});
  if(size<12)out.fontesPequenas.push({el:sel(el),texto:t.slice(0,40),fonte:+size.toFixed(1)});
  if(!isSvg&&(cs.overflowX!=='visible'||cs.textOverflow==='ellipsis')&&!cs.webkitLineClamp.match(/^\\d/)&&el.scrollWidth>el.clientWidth+1)out.textoCortado.push({el:sel(el),texto:t.slice(0,40)});
 });
 document.querySelectorAll('a[href],button,input,select,textarea,summary,[role=button]').forEach(function(el){
  if(!visible(el))return;var r=el.getBoundingClientRect();
  var inline=el.tagName==='A'&&getComputedStyle(el).display==='inline'&&el.parentElement&&ownText(el.parentElement).length>0;
  if(!inline&&(r.width<24||r.height<24))out.alvosToque.push({el:sel(el),texto:(el.innerText||el.getAttribute('aria-label')||'').trim().slice(0,30),largura:Math.round(r.width),altura:Math.round(r.height),nivel:'abaixo de 24px (falha WCAG 2.2 AA)'});
  else if(!inline&&(r.width<44||r.height<44))out.alvosToque.push({el:sel(el),texto:(el.innerText||el.getAttribute('aria-label')||'').trim().slice(0,30),largura:Math.round(r.width),altura:Math.round(r.height),nivel:'abaixo de 44px (recomendado)'});
 });
 document.querySelectorAll('body *').forEach(function(el){
  if(out.vazandoTela.length>=20||!visible(el))return;var r=el.getBoundingClientRect();if(r.right<=W+1&&r.left>=-1)return;
  for(var p=el.parentElement;p&&p!==document.body;p=p.parentElement){if(getComputedStyle(p).overflowX!=='visible')return;}
  if(getComputedStyle(el).position==='fixed')return;
  out.vazandoTela.push({el:sel(el),esquerda:Math.round(r.left),direita:Math.round(r.right)});
 });
 parent.postMessage(out,'*');
}
addEventListener('load',function(){setTimeout(run,1500);});
})();</script>`;

let html = fs.readFileSync(path.join(copy, 'index.html'), 'utf8');
html = html.replace('</head>', FORCE + '</head>').replace(/<\/body>/i, PROBE + '</body>');
fs.writeFileSync(path.join(copy, '_audit.html'), html);
// Página sem a sonda, só para os prints
fs.writeFileSync(path.join(copy, '_shot.html'),
    fs.readFileSync(path.join(copy, 'index.html'), 'utf8').replace('</head>', FORCE + '</head>'));

function browser(args) {
    try {
        return execFileSync(BROWSER, ['--headless=new', '--disable-gpu', '--hide-scrollbars', ...args],
            { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 120000 });
    } catch (e) { return e.stdout || ''; }
}

// 1) Medições: um iframe por largura (a janela headless não fica menor que ~500px)
const frames = WIDTHS.map(w => `<iframe src="_audit.html" style="border:0;width:${w}px;height:900px"></iframe>`).join('');
fs.writeFileSync(path.join(copy, '_wrap.html'), `<!doctype html><body style="margin:0">${frames}
<pre id="OUT"></pre><script>var res=[];addEventListener('message',function(e){res.push(e.data);
if(res.length===${WIDTHS.length}){res.sort(function(a,b){return a.largura-b.largura});document.getElementById('OUT').textContent=JSON.stringify(res);}});</script></body>`);
const dom = browser(['--virtual-time-budget=20000', '--window-size=1400,1000', '--dump-dom', pathToFileURL(path.join(copy, '_wrap.html')).href]);
const m = dom.match(/<pre id="OUT">([\s\S]*?)<\/pre>/);
const txt = m ? m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : '';
const medidas = txt ? JSON.parse(txt) : { erro: 'sem resultado do navegador' };

// 2) Prints fatiados: 375px (4 fatias lado a lado por imagem) e 1280px (1 por imagem)
const shots = path.join(tmp, 'shots');
fs.mkdirSync(shots);
const prints = [];
for (const [w, cols] of [[375, 4], [1280, 1]]) {
    const med = Array.isArray(medidas) && medidas.find(x => x.largura === w);
    const H = Math.min(med ? med.alturaPagina : 9000, 20000), slice = 1000;
    const n = Math.ceil(H / slice);
    for (let i = 0; i < n; i += cols) {
        const cells = [];
        for (let k = i; k < Math.min(n, i + cols); k++) {
            cells.push(`<div style="width:${w}px;height:${slice}px;overflow:hidden;flex:none"><iframe src="_shot.html" style="border:0;width:${w}px;height:${H}px;margin-top:-${k * slice}px"></iframe></div>`);
        }
        const name = `w${w}-${String(i / cols + 1).padStart(2, '0')}.png`;
        fs.writeFileSync(path.join(copy, '_s.html'), `<!doctype html><body style="margin:0;background:#000;display:flex;gap:8px">${cells.join('')}</body>`);
        const file = path.join(shots, name);
        browser(['--virtual-time-budget=5000', `--window-size=${cells.length * (w + 8)},${slice}`, `--screenshot=${file}`, pathToFileURL(path.join(copy, '_s.html')).href]);
        if (fs.existsSync(file)) prints.push({ arquivo: file, largura: w, fatias: `${i * slice}-${Math.min(n, i + cols) * slice}px` });
    }
}

console.log(JSON.stringify({ copiaTemporaria: copy, prints, medidas }, null, 1));
