import Link from 'next/link';
import { redirect } from 'next/navigation';
import { usuarioAtual, podeAcessar, type Tela } from '../../lib/matinal-auth';

export const dynamic = 'force-dynamic';

const dashboards: { rota: Tela; nome: string }[] = [
  { rota: 'faturamento', nome: 'Faturamento' },
  { rota: 'entrada', nome: 'Entrada' },
  { rota: 'cobertura', nome: 'Cobertura de Carteira' },
  { rota: 'projetos-especiais', nome: 'Projetos Especiais' },
  { rota: 'brinquedos', nome: 'Brinquedos' },
];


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

export default async function Matinal() {
  const usuario = await usuarioAtual();
  if (!usuario) redirect('/login');
  return <main style={{ minHeight: '100vh', background: '#f3f5f9', fontFamily: 'Arial, sans-serif', padding: 30 }}>
    <div style={{ maxWidth: 1050, margin: '0 auto' }}>
      <Link href="/portal" style={{ color: '#ff6900', textDecoration: 'none', fontWeight: 700 }}>← Voltar ao menu</Link>
      <h1 style={{ color: '#222b39', marginTop: 30 }}>Matinal Comercial</h1>
      <p style={{ color: '#64748b' }}>Selecione o painel que deseja consultar.</p>
      <nav className="mp-grid">
        {dashboards.filter(d => podeAcessar(usuario, d.rota)).map(d => <Link key={d.rota} href={'/' + d.rota} className="mp-card"><IconeMenu rota={'/' + d.rota} /><strong>{d.nome}</strong></Link>)}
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
  </main>;
}
