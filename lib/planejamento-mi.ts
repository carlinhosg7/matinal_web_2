import 'server-only';
import { abrirDrive } from './drive-source';
const canais=['Sul','Norte / Nordeste','Rem','SPI','Centro Oeste','SPC','MS/MT','RN','B2B'];
const soma=(a:number[])=>a.reduce((x,y)=>x+y,0);
export async function carregarPlanejamentoMI(){
 const wb=await abrirDrive('PLANEJAMENTO 2027 - OFICIAL - 2.xlsx');
 const s=wb.Sheets['Metas Mensais']; if(!s)throw Error('Aba Metas Mensais ausente');
 function matriz(inicio:number){
 const linhas=canais.map((canal,i)=>{
 const n=inicio+i;if(String(s['A'+n]?.v??'').trim().toLowerCase()!==canal.toLowerCase())throw Error('Canal inesperado: '+n);
 const meses=['B','C','D','E','F','G'].map(c=>{const cell=s[c+n];if(!cell||(!cell.f&&cell.v==null)||cell.v==='')return null;if(cell.t==='e'||typeof cell.v!=='number'||!Number.isFinite(cell.v))throw Error('Meta invalida: '+c+n);return cell.v as number;});
 return {canal,meses,semestre:soma(meses.map(v=>v??0))};});
 const meses=Array.from({length:6},(_,i)=>soma(linhas.map(r=>r.meses[i]??0)));const semestre=soma(meses);
 if(String(s['A'+(inicio+9)]?.v).trim().toLowerCase()!=='subtotal mi')throw Error('Subtotal MI ausente');
 ['B','C','D','E','F','G'].forEach((c,i)=>{const v=s[c+(inicio+9)]?.v;if(typeof v!=='number'||Math.abs(v-(i===6?semestre:meses[i]))>.02)throw Error('Subtotal MI divergente: '+c);});
 return {linhas:linhas.filter(r=>!['MS/MT','RN'].includes(r.canal)).map(r=>({...r,percentual:semestre?r.semestre/semestre:0})),meses,semestre};}
 return {faturamento:matriz(5),entrada:matriz(21)};
}