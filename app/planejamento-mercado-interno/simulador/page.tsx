import Link from 'next/link';
import { redirect } from 'next/navigation';
import { usuarioAtual } from '../../../lib/matinal-auth';
import { carregarProjecaoMI } from '../../../lib/projecao-mi';
import Painel from './painel';
import {carregarSnapshotMI} from '../../../lib/planejamento-snapshot';
type H={tipo:string;codigo:string;ano:number;mes:number;valor:number;pares:number;registros:number;codigos:string};
export const dynamic='force-dynamic';export const runtime='nodejs';
export default async function Page(){
 const user=await usuarioAtual();if(!user)redirect('/login');
 if(!(user.perfil==='ADMINISTRADOR'||(user.perfil==='GERENTE'&&user.telas.includes('faturamento')&&user.telas.includes('entrada'))))redirect('/portal');
 let quantidades:H[]|null=null;
 let dados:Awaited<ReturnType<typeof carregarProjecaoMI>>|null=null;
 try{dados=await carregarProjecaoMI(); const snap=await carregarSnapshotMI('pares'); const hs=snap.historico as H[]; if(hs.length!==2400||hs.some(h=>!Number.isSafeInteger(h.pares)))throw Error('Snapshot de pares invalido'); const idx=new Map(hs.map(h=>[[h.tipo,h.codigo,h.ano,h.mes].join("|"),h])); for(const t of ["entrada","faturamento"] as const)for(const g of dados[t])for(const r of g.rows)for(const h of r.historico){const q=idx.get([t,r.codigo,h.ano,h.mes].join("|"));if(!q||Math.abs(q.valor-h.valor)>0.005||q.registros!==h.registros||q.codigos!==h.codigos)throw Error("Historicos divergentes");} quantidades=hs;}catch(e){console.error('[projecao-mi]',e);}
 return <main style={{minHeight:'100vh',background:'#f3f5f9',fontFamily:'Arial,sans-serif',padding:20,color:'#163b65'}}><div style={{maxWidth:1600,margin:'auto'}}><header style={{background:'white',padding:20,borderRadius:14,display:'flex',alignItems:'center',gap:18,flexWrap:'wrap'}}><img src="/kidy-logo.png" alt="Kidy" style={{width:120}}/><div style={{flex:1}}><h1 style={{margin:0,fontSize:24}}>Simulador de Metas por Representante 2027</h1><p>Mercado interno · Janeiro a junho · Histórico 2025 e 2026</p></div><Link href="/planejamento-mercado-interno">Voltar ao planejamento</Link></header>{dados&&quantidades?<Painel dados={dados} quantidades={quantidades} usuario={user.id}/>:<p role="alert">Simulador indisponível. Confira o snapshot histórico e a leitura das metas oficiais. Consulte o terminal.</p>}</div></main>;
}
