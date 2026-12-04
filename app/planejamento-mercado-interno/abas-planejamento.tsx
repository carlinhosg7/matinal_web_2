'use client';
import {useState} from 'react';
import type {carregarPlanejamentoMI} from '../../lib/planejamento-mi';
import type {carregarProjecaoMI} from '../../lib/projecao-mi';
import Matriz from './matriz';
import Comparativo from './comparativo';
import styles from './matriz.module.css';
export default function Abas({dados,historico}:{dados:Awaited<ReturnType<typeof carregarPlanejamentoMI>>;historico:Awaited<ReturnType<typeof carregarProjecaoMI>>|null}){
 const [aba,setAba]=useState('metas');
 return <><nav className={styles.bar} aria-label="Visões do planejamento" style={{justifyContent:'flex-start',marginTop:18}}><button type="button" className={aba==='metas'?styles.active:''} aria-pressed={aba==='metas'} onClick={()=>setAba('metas')}>Metas regionais</button><button type="button" className={aba==='historico'?styles.active:''} aria-pressed={aba==='historico'} onClick={()=>setAba('historico')}>Histórico × Metas</button></nav><div hidden={aba!=='metas'}><Matriz dados={dados}/></div>{aba==='historico'&&(historico?<Comparativo dados={historico}/>:<section className={styles.card}><p>Histórico indisponível. Confira o snapshot de projeção no servidor e consulte o terminal.</p></section>)}</>;
}