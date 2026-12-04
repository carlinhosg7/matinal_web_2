import 'server-only';
import {carregarSnapshotMI} from './planejamento-snapshot';
import { carregarPlanejamentoMI } from './planejamento-mi';
export type Tipo='faturamento'|'entrada';
type Rep={codigo:string;nome:string;regional:string;anteriores:string[];anterioresValidos:string[];anterioresBloqueados:string[]};
type Hist={tipo:Tipo;codigo:string;ano:number;mes:number;valor:number;registros:number;fonte:string;codigos:string};
type Snapshot={versao:number;geradoEm:string;cadastro:Rep[];historico:Hist[];arquivos:unknown[];conflitos:Record<string,{ativos:boolean;destinos:string[]}>};
const sum=(a:number[])=>a.reduce((x,y)=>x+y,0);
const canon=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]/g,'').toUpperCase();
const cents=(v:number)=>Math.round(v*100);
function distribuir(meta:number,pesos:number[],codigos:string[]){
 const total=cents(meta);if(!Number.isSafeInteger(total)||total<0)throw Error('Meta regional invalida');
 const base=sum(pesos);if(!(base>0))throw Error('Pesos invalidos');
 const exatos=pesos.map(v=>total*v/base);const alocados=exatos.map(Math.floor);
 const ordem=exatos.map((v,i)=>({i,resto:v-alocados[i]})).sort((a,b)=>b.resto-a.resto||codigos[a.i].localeCompare(codigos[b.i]));
 const falta=total-sum(alocados);if(falta<0||falta>ordem.length)throw Error('Rateio inconsistente');
 for(let j=0;j<falta;j++)alocados[ordem[j].i]++;
 if(sum(alocados)!==total)throw Error('Rateio nao fechou');return alocados;
}
export async function carregarProjecaoMI(){
 // Primeira etapa: snapshot agregado no computador. Nao publicar sem fonte remota autenticada.

 const snapshot=await carregarSnapshotMI('historico') as Snapshot;
 if(snapshot.versao!==1||snapshot.cadastro.length!==50||snapshot.arquivos.length!==12||snapshot.historico.length!==2400)throw Error('Snapshot invalido');
 const oficial=await carregarPlanejamentoMI();
 const index=new Map<string,Hist>();for(const h of snapshot.historico){const k=[h.tipo,h.codigo,h.ano,h.mes].join('|');if(index.has(k)||!Number.isFinite(h.valor))throw Error('Historico invalido: '+k);index.set(k,h);}
 const hist=(t:Tipo,r:Rep,a:number,m:number)=>{const h=index.get([t,r.codigo,a,m].join('|'));if(!h)throw Error('Historico incompleto: '+r.codigo);return h;};
 function montar(tipo:Tipo){
  const linhas=oficial[tipo].linhas;const grupos=linhas.map(reg=>{
   const reps=snapshot.cadastro.filter(r=>canon(r.regional)===canon(reg.canal));if(!reps.length)throw Error('Regional sem representantes: '+reg.canal);
   const anos=[2025,2026];const historicos=reps.map(r=>anos.map(a=>Array.from({length:12},(_,m)=>hist(tipo,r,a,m+1))));
   const sem=historicos.map(h=>h.map(a=>sum(a.slice(0,6).map(x=>Math.max(0,x.valor)))));
   const ausente=historicos.map(h=>h.every(a=>a.slice(0,6).every(x=>x.registros===0)));
   const pesos:number[][]=[];const notas:string[][]=Array.from({length:reps.length},()=>[]);const metas:number[][]=Array.from({length:reps.length},()=>[]);
   for(let m=0;m<6;m++){
    const bases=anos.map((_,a)=>{const vals=historicos.map(h=>Math.max(0,h[a][m].valor));if(sum(vals)>0)return vals;const s=sem.map(h=>h[a]);return sum(s)>0?s:null;});
    const shares=bases.filter((b):b is number[]=>b!==null).map(b=>b.map(v=>v/sum(b)));
    const p=reps.map((_,i)=>shares.length?sum(shares.map(s=>s[i]))/shares.length:1);
    const positivos=p.filter((v,i)=>v>0&&!ausente[i]);const media=positivos.length?sum(positivos)/positivos.length:1;
    for(let i=0;i<reps.length;i++){
     if(!shares.length){p[i]=1;notas[i].push('RATEIO IGUAL PROVISORIO');}
     else if(ausente[i]){p[i]=media;notas[i].push('SEM HISTORICO: MEDIA PROVISORIA');}
     else notas[i].push(bases.some(b=>b===null)?'UM ANO DISPONIVEL':bases.some((b,a)=>b!==null&&sum(historicos.map(h=>Math.max(0,h[a][m].valor)))===0)?'FALLBACK SEMESTRE':'MEDIA MENSAL 50/50');
    }
    const alocados=distribuir(reg.meses[m]??0,p,reps.map(r=>r.codigo));
    for(let i=0;i<reps.length;i++)metas[i].push(alocados[i]);pesos.push(p.map(v=>v/sum(p)));
   }
   const total=reg.meses.map(v=>cents(v??0));
   const rows=reps.map((r,i)=>({...r,metas:metas[i],semestre:sum(metas[i]),pct:sum(total)?sum(metas[i])/sum(total):0,h2025:sum(historicos[i][0].slice(0,6).map(x=>x.valor)),h2026:sum(historicos[i][1].slice(0,6).map(x=>x.valor)),historico:historicos[i].flat(),pesos:pesos.map(p=>p[i]),notas:notas[i],provisorio:ausente[i]||notas[i].some(n=>n.includes('PROVISORI'))}));
   for(let m=0;m<6;m++)if(sum(rows.map(r=>r.metas[m]))!==total[m])throw Error('Divergencia regional '+reg.canal);
   return {regional:reg.canal,rows,total,semestre:sum(total)};
  });
  if(sum(grupos.map(g=>g.rows.length))!==snapshot.cadastro.length)throw Error('Cadastro regional nao conciliado');
  return grupos;
 }
 return {faturamento:montar('faturamento'),entrada:montar('entrada'),geradoEm:snapshot.geradoEm,conflitos:snapshot.conflitos};
}
