import Link from 'next/link';
import { redirect } from 'next/navigation';
import { usuarioAtual } from '../../lib/matinal-auth';
import { carregarPlanejamentoMI } from '../../lib/planejamento-mi';
import Abas from './abas-planejamento';
import {carregarProjecaoMI} from '../../lib/projecao-mi';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export default async function Page(){
 const user=await usuarioAtual();if(!user)redirect('/login');
 if(!(user.perfil==='ADMINISTRADOR'||(user.perfil==='GERENTE'&&user.telas.includes('faturamento')&&user.telas.includes('entrada'))))redirect('/portal');
 let dados:Awaited<ReturnType<typeof carregarPlanejamentoMI>>|null=null;
 try{dados=await carregarPlanejamentoMI();}catch(e){console.error('[planejamento-mi]',e);}
 let historico:Awaited<ReturnType<typeof carregarProjecaoMI>>|null=null;
 if(dados){try{historico=await carregarProjecaoMI();}catch(e){console.error('[comparativo-mi]',e);}}
 return <main style={{minHeight:'100vh',background:'#f3f5f9',fontFamily:'Arial,sans-serif',padding:20,color:'#163b65'}}><div style={{maxWidth:1500,margin:'auto'}}><header style={{background:'white',padding:20,borderRadius:14,display:'flex',alignItems:'center',gap:18,flexWrap:'wrap'}}><img src="/kidy-logo.png" alt="Kidy" style={{width:120}}/><div style={{flex:1}}><h1 style={{margin:0,fontSize:24}}>Planejamento Mercado Interno 2027</h1><p>Janeiro a junho · Metas oficiais</p></div><Link href="/planejamento-mercado-interno/projecao" style={{background:"#fff",color:"#163b65",border:"1px solid #ff6900",padding:"12px 18px",borderRadius:8,fontWeight:700,textDecoration:"none"}}>Projeção por Representante</Link><Link href="/planejamento-mercado-interno/pares" style={{background:"#fff",color:"#163b65",border:"1px solid #ff6900",padding:"12px 18px",borderRadius:8,fontWeight:700,textDecoration:"none"}}>Planejamento em Pares</Link><Link href="/planejamento-mercado-interno/simulador" style={{background:"#fff",color:"#163b65",border:"1px solid #ff6900",padding:"12px 18px",borderRadius:8,fontWeight:700,textDecoration:"none"}}>Simulador de Metas</Link><Link href="/portal">Voltar ao portal</Link></header>{dados?<Abas dados={dados} historico={historico}/>:<p role="alert">Não foi possível carregar a planilha oficial. Confira a integração com o Google Drive.</p>}</div></main>;
}