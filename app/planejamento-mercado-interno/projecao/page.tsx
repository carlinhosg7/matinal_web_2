import Link from 'next/link';
import { redirect } from 'next/navigation';
import { usuarioAtual } from '../../../lib/matinal-auth';
import { carregarProjecaoMI } from '../../../lib/projecao-mi';
import Painel from './painel';
export const dynamic='force-dynamic';export const runtime='nodejs';
export default async function Page(){
 const user=await usuarioAtual();if(!user)redirect('/login');
 if(!(user.perfil==='ADMINISTRADOR'||(user.perfil==='GERENTE'&&user.telas.includes('faturamento')&&user.telas.includes('entrada'))))redirect('/portal');
 let dados:Awaited<ReturnType<typeof carregarProjecaoMI>>|null=null;
 try{dados=await carregarProjecaoMI();}catch(e){console.error('[projecao-mi]',e);}
 return <main style={{minHeight:'100vh',background:'#f3f5f9',fontFamily:'Arial,sans-serif',padding:20,color:'#163b65'}}><div style={{maxWidth:1600,margin:'auto'}}><header style={{background:'white',padding:20,borderRadius:14,display:'flex',alignItems:'center',gap:18,flexWrap:'wrap'}}><img src="/kidy-logo.png" alt="Kidy" style={{width:120}}/><div style={{flex:1}}><h1 style={{margin:0,fontSize:24}}>Projeção por Representante 2027</h1><p>Mercado interno · Janeiro a junho · Histórico 2025 e 2026</p></div><Link href="/planejamento-mercado-interno">Voltar ao planejamento</Link></header>{dados?<Painel dados={dados}/>:<p role="alert">Projeção indisponível. Confira o snapshot histórico e a leitura das metas oficiais. Consulte o terminal.</p>}</div></main>;
}
