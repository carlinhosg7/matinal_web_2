'use client';
import {useState} from 'react';
import type {carregarProjecaoMI} from '../../lib/projecao-mi';
import styles from './matriz.module.css';
type Dados=Awaited<ReturnType<typeof carregarProjecaoMI>>;
const meses=['Jan','Fev','Mar','Abr','Mai','Jun'];
const tipos=['entrada','faturamento'] as const;
const nomes={entrada:'Entrada',faturamento:'Faturamento'};
const moeda=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
const mi=(v:number)=>'R$ '+(v/1e6).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+' mi';
const soma=(a:number[])=>a.reduce((s,v)=>s+v,0);
const variacao=(a:number,b:number)=>b>0?a/b-1:null;
const pct=(v:number|null)=>v===null?'—':v.toLocaleString('pt-BR',{style:'percent',signDisplay:'exceptZero',minimumFractionDigits:2,maximumFractionDigits:2});
const cor=(v:number|null)=>v===null?'#64748b':v>=0?'#15803d':'#b91c1c';
const cores=['#94a3b8','#64748b','#e95408'];
export default function Comparativo({dados}:{dados:Dados}){
 const [regional,setRegional]=useState('');const [tipo,setTipo]=useState<typeof tipos[number]>('entrada');
 function calcular(t:typeof tipos[number]){
  const grupos=dados[t].filter(g=>!regional||g.regional===regional);const rows=grupos.flatMap(g=>g.rows);
  const valores=meses.map((_,i)=>[2025,2026].map(a=>soma(rows.flatMap(r=>r.historico.filter(h=>h.ano===a&&h.mes===i+1).map(h=>h.valor)))).concat(soma(grupos.map(g=>g.total[i]))/100));
  return {valores,totais:[0,1,2].map(i=>soma(valores.map(v=>v[i])))};
 }
 const atual=calcular(tipo);const max=Math.max(1,...atual.valores.flat().map(Math.abs));
 return <section className={styles.card}>
 <div className={styles.bar}><h2>HISTÓRICO × METAS 2027</h2><label>Regional <select value={regional} onChange={e=>setRegional(e.target.value)} style={{padding:10,border:'1px solid #cbd5e1',borderRadius:8}}><option value="">Mercado interno</option>{dados.entrada.map(g=><option key={g.regional}>{g.regional}</option>)}</select></label></div>
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,340px),1fr))',gap:16,margin:'16px 0 24px'}}>{tipos.map(t=>{const {totais}=calcular(t);const limite=Math.max(1,...totais.map(Math.abs));const delta=variacao(totais[2],totais[1]);return <div key={t} style={{border:'1px solid #dbe2ea',borderRadius:12,padding:18}}><h2>{nomes[t]} · Janeiro a junho</h2>{totais.map((v,i)=><div key={i} style={{display:'grid',gridTemplateColumns:'42px 1fr 110px',alignItems:'center',gap:8,margin:'12px 0'}}><span>{2025+i}</span><div style={{background:'#f1f5f9',borderRadius:5}}><div style={{width:Math.abs(v)/limite*100+'%',height:24,background:cores[i],borderRadius:5}}/></div><strong style={{textAlign:'right',fontSize:13}}>{mi(v)}</strong></div>)}<div style={{borderTop:'1px solid #dbe2ea',paddingTop:14,marginTop:18}}><small>Crescimento planejado sobre 2026</small><strong style={{display:'block',fontSize:24,color:cor(delta),marginTop:6}}>{pct(delta)}</strong></div></div>})}</div>
 <div className={styles.bar}><h2>COMPARATIVO MÊS A MÊS</h2><div>{tipos.map(t=><button type="button" key={t} className={tipo===t?styles.active:''} aria-pressed={tipo===t} onClick={()=>setTipo(t)}>{nomes[t]}</button>)}</div></div>
 <div style={{display:'flex',gap:18,flexWrap:'wrap',margin:'12px 0'}}>{['2025 realizado','2026 realizado','2027 meta'].map((n,i)=><span key={n} style={{fontSize:12}}><span style={{display:'inline-block',width:12,height:12,background:cores[i],marginRight:6}}/>{n}</span>)}</div>
 <div style={{overflowX:'auto'}}><div style={{display:'grid',gridTemplateColumns:'repeat(6,1fr)',gap:12,minWidth:540}}>{atual.valores.map((vs,i)=><div key={i} style={{textAlign:'center'}}><div style={{height:190,display:'flex',alignItems:'flex-end',justifyContent:'center',gap:4,borderBottom:'1px solid #cbd5e1'}}>{vs.map((v,j)=><div key={j} title={`${2025+j}: ${moeda.format(v)}`} style={{width:'24%',height:Math.abs(v)/max*100+'%',background:cores[j],borderRadius:'4px 4px 0 0'}}/>)}</div><strong style={{display:'block',margin:8}}>{meses[i]}</strong></div>)}</div></div>
 <div className={styles.scroll}><table><thead><tr>{['Mês','Realizado 2025','Realizado 2026','Meta 2027','2026 × 2025','Meta × 2026','Diferença R$'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{atual.valores.map((v,i)=><tr key={i}><th>{meses[i]}</th><Celulas v={v}/></tr>)}</tbody><tfoot><tr><th>1º semestre</th><Celulas v={atual.totais}/></tr></tfoot></table></div>
 <p>Histórico atribuído aos representantes elegíveis do cadastro atual (incluindo antecessores conforme regras de projeção). Não equivale necessariamente ao realizado contábil integral. Metas oficiais de 2027; valores históricos em reais, metas convertidas de centavos. Percentuais indisponíveis quando a base é zero ou negativa. Barras representam magnitude; valores com sinal na tabela. Snapshot: {dados.geradoEm}.</p>
 </section>;
}
function Celulas({v}:{v:number[]}){const d1=variacao(v[1],v[0]),d2=variacao(v[2],v[1]);return <>{v.map((x,i)=><td key={i}>{moeda.format(x)}</td>)}<td style={{color:cor(d1)}}>{pct(d1)}</td><td style={{color:cor(d2)}}>{pct(d2)}</td><td style={{color:cor(v[2]-v[1])}}>{moeda.format(v[2]-v[1])}</td></>;}