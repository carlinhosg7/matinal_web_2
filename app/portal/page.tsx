import { redirect } from 'next/navigation';
import Link from 'next/link';
import { usuarioAtual } from '../../lib/matinal-auth';
import Sair from './sair';

export const dynamic = 'force-dynamic';

const modulos = [
  
  { nome: 'Matinal', rota: '/matinal', detalhe: 'Indicadores comerciais' },
  { nome: 'Entrada Semanal', rota: '/entrada-semanal', detalhe: 'Metas e realizado por regional' },
  { nome: 'Representantes', rota: '/representantes', detalhe: 'Gestão de representantes' },
  { nome: 'Kidex', rota: '/kidex', detalhe: 'Indicadores Kidex' },
  { nome: 'Export', rota: '/export', detalhe: 'Exportação' },
  {
    nome: 'Faturamento Realizado',
    rota: '/faturamento-realizado',
    detalhe: 'Metas e tendencias de faturamento'
  },
  { nome: 'Planejamento Mercado Interno 2027', rota: '/planejamento-mercado-interno', detalhe: 'Metas de faturamento e entrada' },
] as const;


function IconeMenu({ rota }: { rota: string }) {

    const desenhos: Record<string, string> = {
        '/matinal': 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
        '/faturamento': 'M4 21V11h4v10z M10 21V3h4v18z M16 21V7h4v14z',
        '/entrada': 'M2 3h3l3 12h11l3-9H6 M9 20h.01 M18 20h.01',
        '/entrada-semanal': 'M3 5h18v16H3z M7 2v6 M17 2v6 M3 10h18 M7 14h3 M14 14h3 M7 17h3',
        '/representantes': 'M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21v-3a6 6 0 0 1 12 0v3 M16 5a4 4 0 0 1 0 8 M22 21v-3a5 5 0 0 0-5-5',
        '/cobertura': 'M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21v-3a6 6 0 0 1 12 0v3 M16 5a4 4 0 0 1 0 8 M22 21v-3a5 5 0 0 0-5-5',
        '/projetos-especiais': 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
        '/brinquedos': 'M12 2 22 7 12 12 2 7z M2 7v10l10 5 10-5V7 M12 12v10',
        '/kidex': 'M2 4h13v13H2z M15 9h4l3 4v4h-7 M5 19a2 2 0 1 0 4 0 2 2 0 0 0-4 0z M16 19a2 2 0 1 0 4 0 2 2 0 0 0-4 0z',
        '/export': 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M2 12h20 M12 2c-6 6-6 14 0 20 M12 2c6 6 6 14 0 20',
        '/faturamento-realizado': 'M3 3v18h18 M6 16l5-6 4 3 6-8 M16 5h5v5',
        '/admin/usuarios': 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21v-3a8 8 0 0 1 16 0v3 M9 17l2 2 4-4'
    };

    return (
        <svg
            width="34"
            height="34"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ff6900"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d={desenhos[rota] || desenhos['/matinal']} />
        </svg>
    );
}

export default async function Portal() {
  const usuario = await usuarioAtual();
  if (!usuario) redirect('/login');
  const modulosVisiveis = usuario.perfil === 'EXPORTACAO'
    ? [
        { nome: 'Entrada', rota: '/entrada', detalhe: 'Metas e realizado de entrada' },
        { nome: 'Exportação', rota: '/export', detalhe: 'Indicadores de exportação' },
      ].filter(m => usuario.telas.includes(m.rota === '/entrada' ? 'entrada' : 'export'))
    : modulos;
  return (
    <main style={{ minHeight: '100vh', background: '#f3f5f9', fontFamily: 'Arial, sans-serif', padding: '30px 20px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <header style={{ background: '#fff', padding: '22px 26px', borderRadius: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, flexWrap: 'wrap', boxShadow: '0 4px 22px #1720330c' }}>
          <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ width: 140, height: 66, display: 'flex', alignItems: 'center' }}>
              <img src="/kidy-logo.png" alt="KIDY" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
            </div>
            <div><h1 style={{ margin: '0 0 6px', fontSize: 23, color: '#222b39' }}>Matinal Comercial Nacional</h1><div style={{ color: '#64748b', fontSize: 14 }}>{usuario.nome} · {usuario.perfil}</div></div>
          </div>
          <Sair />
        </header>
        <h2 style={{ margin: '32px 0 18px', fontSize: 21, color: '#1f2937' }}>Menu de acesso</h2>
        <nav className="mp-grid">
          {modulosVisiveis.filter(m => (m.rota !== '/planejamento-mercado-interno' || usuario.perfil === 'ADMINISTRADOR' || (usuario.perfil === 'GERENTE' && usuario.telas.includes('faturamento') && usuario.telas.includes('entrada')))).map(m => <Link key={m.rota} href={m.rota} className="mp-card"><IconeMenu rota={m.rota} /><strong>{m.nome}</strong><span>{m.detalhe}</span></Link>)}
          {usuario.perfil === 'ADMINISTRADOR' && <Link href="/admin/usuarios" className="mp-card"><IconeMenu rota={"/admin/usuarios"} /><strong>Cadastro de Usuários</strong><span>Acessos e permissões</span></Link>}
        </nav>
<style>{`
    .mp-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0,1fr));
        gap: 14px;
        margin-top: 20px;
    }

    .mp-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        background: #ffffff;
        border: 2px solid #ff6900;
        border-radius: 16px;
        min-height: 112px;
        padding: 14px;
        gap: 8px;
        color: #163b65;
        text-decoration: none;
        box-shadow: 0 3px 10px #163b6508;
        transition: transform .18s,
                    background .18s,
                    box-shadow .18s;
    }

    .mp-card:hover {
        background: #fff5e9;
        transform: translateY(-2px);
        box-shadow: 0 7px 20px #ff690020;
    }

    .mp-card:focus-visible {
        outline: 3px solid #163b65;
        outline-offset: 3px;
    }

    .mp-card strong {
        font-size: 15px;
        font-weight: 800;
        text-transform: uppercase;
        color: #163b65;
    }

    .mp-card span {
        font-size: 12px;
        color: #64748b;
    }

    @media (max-width: 480px) {
        .mp-grid {
            gap: 8px;
        }

        .mp-card {
            min-height: 100px;
            padding: 10px 5px;
        }

        .mp-card strong {
            font-size: 12px;
        }

        .mp-card span {
            font-size: 10px;
        }
    }
`}</style>

      </div>
    </main>
  );
}
