'use client';
import {useState,useEffect,useMemo} from 'react';
import * as XLSX from 'xlsx';
import type {carregarProjecaoMI,Tipo} from '../../../lib/projecao-mi';
import styles from '../matriz.module.css';
type Dados=Awaited<ReturnType<typeof carregarProjecaoMI>>;
type H={tipo:string;codigo:string;ano:number;mes:number;valor:number;pares:number;registros:number;codigos:string};
type Celula={valor:number;pares:number};
type Ajustes=Record<string,Celula>;
type Salvo={id:string;nome:string;data:string;base:string;ajustes:Ajustes};
const meses=['Jan','Fev','Mar','Abr','Mai','Jun'];
const tipos=['faturamento','entrada'] as const;
const sum=(a:number[])=>a.reduce((s,v)=>s+v,0);
const money=(c:number)=> (c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const num=(v:number)=>v.toLocaleString('pt-BR');
const inp={padding:8,border:'1px solid #cbd5e1',borderRadius:6};
const key=(t:Tipo,c:string,m:number)=>`${t}|${c}|${m}`;
const valido=(v:unknown):v is Celula=>!!v&&typeof v==='object'&&Number.isSafeInteger((v as Celula).valor)&&Number.isSafeInteger((v as Celula).pares)&&(v as Celula).valor>=0&&(v as Celula).pares>=0;
export default function Painel({dados,quantidades,usuario}:{dados:Dados;quantidades:H[];usuario:string}){
 const [tipo,setTipo]=useState<Tipo>('faturamento'),[regional,setRegional]=useState(''),[rep,setRep]=useState(''),[mes,setMes]=useState('0');
 const [ajustes,setAjustes]=useState<Ajustes>({}),[nome,setNome]=useState(''),[salvos,setSalvos]=useState<Salvo[]>([]),[selecionado,setSelecionado]=useState(''),[msg,setMsg]=useState(''),[pronto,setPronto]=useState(false);
 const storage=usuario;
 const base=useMemo(()=>{
  const grupos=tipos.flatMap(t=>dados[t].map(g=>{
   const cs=new Set(g.rows.map(r=>r.codigo));
   const pm=(ano:number)=>{const hs=quantidades.filter(h=>h.tipo===t&&h.ano===ano&&h.mes<=6&&cs.has(h.codigo));const q=sum(hs.map(h=>h.pares)),v=sum(hs.map(h=>h.valor));return q>0&&v>0?Math.round(v/q*100)/100:null;};
   const p25=pm(2025),p26=pm(2026);const p=p26;
   const qs=g.total.map(v=>p?Math.round(v/100/p):null);
   const dist=qs.map((q,i)=>{if(q===null)return g.rows.map(()=>null);if(!g.total[i])return g.rows.map(()=>0);const ex=g.rows.map(r=>q*r.metas[i]/g.total[i]);const a=ex.map(Math.floor);const ordem=ex.map((v,j)=>({j,resto:v-a[j]})).sort((x,y)=>y.resto-x.resto||x.j-y.j);const falta=q-sum(a);for(let j=0;j<falta;j++)a[ordem[j].j]++;return a;});
   return {...g,t,p25,p26,qs,reps:g.rows.map((r,j)=>({...r,pares:dist.map(d=>d[j])}))};
  }));
  const assinatura=JSON.stringify(grupos.map(g=>[g.t,g.regional,g.total,g.qs,g.reps.map(r=>[r.codigo,r.metas,r.pares])]));
  return {grupos,assinatura};
 },[dados,quantidades]);
 useEffect(()=>{let ativo=true;setPronto(false);fetch('/api/planejamento-mi-simulacoes',{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();const a=await r.json();if(ativo){setSalvos(a);setPronto(true);}}).catch(()=>{if(ativo)setMsg('Não foi possível carregar simulações do Supabase.');});return()=>{ativo=false;};},[storage]);
 const grupos=base.grupos.filter(g=>g.t===tipo&&(!regional||regional===g.regional));
 const mesesAtivos=mes==='all'?[0,1,2,3,4,5]:[Number(mes)];
 const original=(t:Tipo,r:typeof grupos[number]['reps'][number],i:number):Celula|null=>r.pares[i]===null?null:{valor:r.metas[i],pares:r.pares[i]!};
 const atual=(t:Tipo,r:typeof grupos[number]['reps'][number],i:number)=>ajustes[key(t,r.codigo,i)]??original(t,r,i);
 const rows=grupos.flatMap(g=>g.reps.filter(r=>!rep||r.codigo===rep).map(r=>({g,r})));
 const resumo=grupos.flatMap(g=>mesesAtivos.map(i=>{const cs=g.reps.map(r=>atual(tipo,r,i));return {regional:g.regional,i,meta:g.total[i],metaP:g.qs[i],valor:sum(cs.map(c=>c?.valor??0)),pares:cs.some(c=>c===null)?null:sum(cs.map(c=>c!.pares))};}));
 const alvo=sum(resumo.map(r=>r.meta)),distrib=sum(resumo.map(r=>r.valor));
 const alvoP=resumo.some(r=>r.metaP===null)?null:sum(resumo.map(r=>r.metaP!));const distP=resumo.some(r=>r.pares===null)?null:sum(resumo.map(r=>r.pares!));
 function editar(r:typeof grupos[number]['reps'][number],i:number,c:Celula,campo:'valor'|'pares'|'pm',texto:string,precoBase:number|null){
  if(texto.trim()==='')return;const n=Number(texto);if(!Number.isFinite(n)||n<0)return;let novo={...c};const p=c.pares>0&&c.valor>0?c.valor/c.pares/100:precoBase;
  if(campo==='valor'){novo.valor=Math.round(n*100);novo.pares=p&&p>0?Math.round(n/p):0;}
  if(campo==='pares'){novo.pares=Math.round(n);novo.valor=p&&p>0?Math.round(n*p*100):0;}
  if(campo==='pm'){if(n<=0)return;novo.pares=Math.round(c.valor/100/n);novo.valor=c.valor;}
  if(valido(novo))setAjustes(a=>({...a,[key(tipo,r.codigo,i)]:novo}));
 }
 async function salvar(){if(!nome.trim()){setMsg('Informe um nome para a simulação.');return;}setPronto(false);const s={id:crypto.randomUUID(),nome:nome.trim().slice(0,100),data:new Date().toISOString(),base:base.assinatura,ajustes:{...ajustes}};try{const r=await fetch('/api/planejamento-mi-simulacoes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(s)});if(!r.ok)throw Error();setSalvos(await r.json());setSelecionado(s.id);setMsg('Simulação salva no Supabase.');}catch{setMsg('Falha ao salvar. Exporte o Excel ou tente novamente.');}finally{setPronto(true);}}
 function carregar(){const s=salvos.find(x=>x.id===selecionado);if(!s)return;if(s.base!==base.assinatura){setMsg('A base oficial mudou. Esta simulação não pode ser aplicada automaticamente.');return;}setAjustes({...s.ajustes});setNome(s.nome);setMsg('Simulação carregada.');}
 function exportar(){const wb=XLSX.utils.book_new();for(const t of tipos){const gruposT=base.grupos.filter(g=>g.t===t);const linhas:(string|number|null)[][]=[['Simulação',nome||'Sem nome'],['Regional','Rep','Nome','Mês','Meta original R$','Pares originais','Valor simulado R$','Pares simulados','PM simulado','Dif. R$','Dif. pares','PM 2025 regional','PM 2026 regional']];for(const g of gruposT)for(const r of g.reps)for(let i=0;i<6;i++){const o=original(t,r,i),a=atual(t,r,i);linhas.push([g.regional,r.codigo,r.nome,meses[i],r.metas[i]/100,o?.pares??null,a?a.valor/100:null,a?.pares??null,a&&a.pares?a.valor/100/a.pares:null,a?(a.valor-r.metas[i])/100:null,a&&o?a.pares-o.pares:null,g.p25,g.p26]);}const ws=XLSX.utils.aoa_to_sheet(linhas);ws['!cols']=linhas[1].map(()=>({wch:20}));XLSX.utils.book_append_sheet(wb,ws,t==='entrada'?'Entrada':'Faturamento');}
 const linhas:(string|number|null)[][]=[['Tipo','Regional','Mês','Meta R$','Distribuído R$','Saldo R$','Meta pares','Distribuído pares','Saldo pares']];for(const g of base.grupos)for(let i=0;i<6;i++){const a=g.reps.map(r=>atual(g.t,r,i));const v=sum(a.map(c=>c?.valor??0));const q=a.some(c=>c===null)?null:sum(a.map(c=>c!.pares));linhas.push([g.t,g.regional,meses[i],g.total[i]/100,v/100,(g.total[i]-v)/100,g.qs[i],q,q!==null&&g.qs[i]!==null?g.qs[i]!-q:null]);}XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(linhas),'Saldos');XLSX.writeFile(wb,'Simulacao_Metas_2027.xlsx');}
 const saldo=(v:number|null,f:(n:number)=>string)=>v===null?'—':v===0?'Fechado':(v>0?'Falta ':'Excede ')+f(Math.abs(v));
 return <section className={styles.card}><div className={styles.bar}><div>{tipos.map(t=><button key={t} className={tipo===t?styles.active:''} onClick={()=>{setTipo(t);setRegional('');setRep('');}}>{t==='entrada'?'Entrada':'Faturamento'}</button>)}</div><label>Regional <select style={inp} value={regional} onChange={e=>{setRegional(e.target.value);setRep('');}}><option value="">Todas</option>{base.grupos.filter(g=>g.t===tipo).map(g=><option key={g.regional}>{g.regional}</option>)}</select></label><label>Representante <select style={inp} value={rep} onChange={e=>setRep(e.target.value)}><option value="">Todos</option>{grupos.flatMap(g=>g.reps).sort((a,b)=>Number(a.codigo)-Number(b.codigo)).map(r=><option key={r.codigo} value={r.codigo}>{r.codigo} - {r.nome}</option>)}</select></label><label>Mês <select style={inp} value={mes} onChange={e=>setMes(e.target.value)}>{meses.map((m,i)=><option key={m} value={i}>{m}</option>)}<option value="all">1º semestre</option></select></label><button onClick={exportar}>Exportar Excel</button></div>
 <div style={{display:'flex',gap:24,flexWrap:'wrap',padding:'18px 0'}}>{[['Meta oficial',money(alvo)],['Valor distribuído',money(distrib)],['Saldo em R$',saldo(alvo-distrib,money)],['Meta pares',alvoP===null?'—':num(alvoP)],['Pares distribuídos',distP===null?'—':num(distP)],['Saldo pares',saldo(alvoP===null||distP===null?null:alvoP-distP,num)]].map(([n,v])=><div key={n}><small>{n}</small><strong style={{display:'block',fontSize:20,color:n==='Saldo em R$'?(alvo===distrib?'#15803d':'#b91c1c'):n==='Saldo pares'?(alvoP!==null&&alvoP===distP?'#15803d':'#b91c1c'):'#163b65'}}>{v}</strong></div>)}</div>
 <p>Os saldos consideram todos os representantes das regionais selecionadas, mesmo com filtro individual. A meta em pares usa o PM regional de 2026 arredondado a centavos. PM editado preserva valor; editar valor ou pares mantém o PM efetivo anterior, sujeito a arredondamento.</p>
 <div className={styles.scroll}><table><thead><tr>{['Regional','Rep','Nome','Mês','Meta R$','Meta pares','PM 2025 regional','PM 2026 regional','Valor simulado R$','Pares simulados','PM simulado R$','Dif. R$','Dif. pares'].map(n=><th key={n}>{n}</th>)}</tr></thead><tbody>{rows.flatMap(({g,r})=>mesesAtivos.map(i=>{const o=original(tipo,r,i),a=atual(tipo,r,i);const pm=a&&a.pares?a.valor/100/a.pares:g.p26;return <tr key={key(tipo,r.codigo,i)}><th>{g.regional}</th><td>{r.codigo}</td><td>{r.nome}</td><td>{meses[i]}</td><td>{money(r.metas[i])}</td><td>{o?num(o.pares):'—'}</td><td>{g.p25===null?'—':money(g.p25*100)}</td><td>{g.p26===null?'—':money(g.p26*100)}</td>{a?<><td><input aria-label={'Valor '+r.codigo+' '+meses[i]} key={'v'+key(tipo,r.codigo,i)+a.valor} type="number" min="0" step="0.01" style={{...inp,width:120}} defaultValue={(a.valor/100).toFixed(2)} onBlur={e=>editar(r,i,a,'valor',e.target.value,g.p26)}/></td><td><input aria-label={'Pares '+r.codigo+' '+meses[i]} key={'q'+key(tipo,r.codigo,i)+a.pares} type="number" min="0" step="1" style={{...inp,width:90}} defaultValue={a.pares} onBlur={e=>editar(r,i,a,'pares',e.target.value,g.p26)}/></td><td><input aria-label={'PM '+r.codigo+' '+meses[i]} key={'p'+key(tipo,r.codigo,i)+a.valor+'|'+a.pares} type="number" min="0.01" step="0.01" style={{...inp,width:90}} defaultValue={pm?.toFixed(2)??''} onBlur={e=>editar(r,i,a,'pm',e.target.value,g.p26)}/></td><td>{money(a.valor-r.metas[i])}</td><td>{o?num(a.pares-o.pares):'—'}</td></>:<td colSpan={5}>Preço histórico ausente; revisão necessária.</td>}</tr>;}))}</tbody></table></div>
 <h2 style={{marginTop:24}}>SALDO POR REGIONAL E MÊS</h2><div className={styles.scroll}><table><thead><tr>{['Regional','Mês','Meta R$','Distribuído R$','Saldo R$','Meta pares','Distribuído pares','Saldo pares'].map(n=><th key={n}>{n}</th>)}</tr></thead><tbody>{resumo.map(r=><tr key={r.regional+r.i}><th>{r.regional}</th><td>{meses[r.i]}</td><td>{money(r.meta)}</td><td>{money(r.valor)}</td><td>{saldo(r.meta-r.valor,money)}</td><td>{r.metaP===null?'—':num(r.metaP)}</td><td>{r.pares===null?'—':num(r.pares)}</td><td>{saldo(r.metaP===null||r.pares===null?null:r.metaP-r.pares,num)}</td></tr>)}</tbody></table></div>
 <h2 style={{marginTop:24}}>SIMULAÇÕES SALVAS</h2><div className={styles.bar}><label>Nome <input style={inp} maxLength={100} value={nome} onChange={e=>setNome(e.target.value)}/></label><button disabled={!pronto} onClick={salvar}>Salvar nova simulação</button><select aria-label="Simulações salvas" style={inp} value={selecionado} onChange={e=>setSelecionado(e.target.value)}><option value="">Selecionar simulação</option>{salvos.map(s=><option key={s.id} value={s.id}>{s.nome} — {new Date(s.data).toLocaleString('pt-BR')}</option>)}</select><button disabled={!selecionado} onClick={carregar}>Carregar</button><button onClick={()=>{if(confirm('Restaurar distribuição original nesta simulação?')){setAjustes({});setMsg('Distribuição original restaurada.');}}}>Restaurar projeção</button></div><p role="status">{msg}</p><p>Salvamento no Supabase por usuário, disponível em outros dispositivos. Exportação inclui as duas visões completas. As metas oficiais não são alteradas. Histórico: {dados.geradoEm}.</p></section>;
}
