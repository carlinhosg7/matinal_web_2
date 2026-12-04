import 'server-only';
import {adminDb} from './matinal-auth';
export async function carregarSnapshotMI(tipo:'historico'|'pares'){const {data,error}=await adminDb().from('matinal_planejamento_snapshots').select('dados').eq('tipo',tipo).single();if(error||!data?.dados)throw Error('Snapshot MI indisponivel: '+tipo);return data.dados;}
