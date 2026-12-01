'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Image from 'next/image';

export default function FaturamentoRealizado() {

    const [metaAcumulada, setMetaAcumulada] =
        useState<number | null>(null);

    const [tendenciaAcumulada, setTendenciaAcumulada] =
        useState<number | null>(null);

    const [canaisDia, setCanaisDia] = useState<{
        nome: string;
        meta: number;
        tendencia: number;
        diferenca: number;
        percentual: number | null;
    }[]>([]);

    const [canaisMes, setCanaisMes] = useState<{
        nome: string;
        meta: number;
        tendencia: number;
        diferenca: number;
        percentual: number | null;
    }[]>([]);

    const [abaAtiva, setAbaAtiva] = useState('total-mes');

    const [metaDia, setMetaDia] =
        useState<number | null>(null);

    const [tendenciaDia, setTendenciaDia] =
        useState<number | null>(null);

    const [metaValor, setMetaValor] = useState<number | null>(null);
    const [tendenciaValor, setTendenciaValor] =
        useState<number | null>(null);

    useEffect(() => {
        let ativo = true;

        async function carregarMeta() {
            try {
                const resposta = await fetch(
                    '/api/faturamento-realizado',
                    { cache: 'no-store' }
                );

                if (!resposta.ok) {
                    throw new Error('Falha ao carregar meta');
                }

                const dados = await resposta.json();

                if (ativo) {
                    setCanaisDia(
                        Array.isArray(dados.canaisDia)
                            ? dados.canaisDia
                            : []
                    );
                }

                if (ativo) {
                    setCanaisMes(
                        Array.isArray(dados.canaisMes)
                            ? dados.canaisMes
                            : []
                    );
                }

                if (ativo) {
                    setMetaDia(
                        typeof dados.metaAcumulada === 'number'
                            ? dados.metaAcumulada
                            : null
                    );

                    setTendenciaDia(
                        typeof dados.tendenciaAcumulada === 'number'
                            ? dados.tendenciaAcumulada
                            : null
                    );
                }

                if (ativo) {
                    setMetaAcumulada(
                        typeof dados.metaAcumulada === 'number'
                            ? dados.metaAcumulada
                            : null
                    );

                    setTendenciaAcumulada(
                        typeof dados.tendenciaAcumulada === 'number'
                            ? dados.tendenciaAcumulada
                            : null
                    );
                }

                if (ativo) {
                    setTendenciaValor(
                        typeof dados.tendenciaValor === 'number' &&
                        Number.isFinite(dados.tendenciaValor)
                            ? dados.tendenciaValor
                            : null
                    );
                }

                if (ativo) {
                    setMetaValor(
                        typeof dados.metaValor === 'number'
                            ? dados.metaValor
                            : null
                    );
                }
            } catch {
                if (ativo) {
                    setMetaValor(null);
                    setCanaisMes([]);
                    setCanaisDia([]);
                    setMetaDia(null);
                    setTendenciaDia(null);
                    setMetaAcumulada(null);
                    setTendenciaAcumulada(null);
                    setTendenciaValor(null);
                }
            }
        }

        carregarMeta();

        const timer = setInterval(carregarMeta, 60000);

        return () => {
            ativo = false;
            clearInterval(timer);
        };
    }, []);

    const hoje = new Date();

    const competencia = hoje.toLocaleDateString('pt-BR', {
        month: 'long',
        year: 'numeric',
        timeZone: 'America/Sao_Paulo'
    }).toUpperCase();

    const diferenca =
        metaValor !== null && tendenciaValor !== null
            ? tendenciaValor - metaValor
            : null;

    const percentual =
        metaValor !== null && metaValor > 0 &&
        tendenciaValor !== null
            ? (tendenciaValor / metaValor) * 100
            : null;

    const moeda = (valor: number | null) =>
        valor === null
            ? 'R$ \u2014'
            : valor.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL'
            });

    const diferencaAcumulada =
        metaAcumulada !== null &&
        tendenciaAcumulada !== null
            ? tendenciaAcumulada - metaAcumulada
            : null;

    const percentualAcumulado =
        metaAcumulada !== null &&
        metaAcumulada > 0 &&
        tendenciaAcumulada !== null
            ? tendenciaAcumulada / metaAcumulada * 100
            : null;

    const indicadoresAcumulados = [
        {
            titulo: 'META VALOR',
            valor: moeda(metaAcumulada)
        },
        {
            titulo: 'TEND\u00caNCIA VALOR',
            valor: moeda(tendenciaAcumulada)
        },
        {
            titulo: '% REALIZADO',
            valor: percentualAcumulado === null
                ? '\u2014 %'
                : percentualAcumulado.toLocaleString(
                    'pt-BR',
                    {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }
                  ) + '%'
        },
        {
            titulo: 'DIF. VALOR',
            valor: moeda(diferencaAcumulada)
        }
    ];

    const diferencaDia =
        metaDia !== null && tendenciaDia !== null
            ? tendenciaDia - metaDia
            : null;

    const percentualDia =
        metaDia !== null && metaDia > 0 &&
        tendenciaDia !== null
            ? tendenciaDia / metaDia * 100
            : null;

    const indicadoresDia = [
        {
            titulo: 'META VALOR',
            valor: moeda(metaDia)
        },
        {
            titulo: 'TEND\u00caNCIA VALOR',
            valor: moeda(tendenciaDia)
        },
        {
            titulo: '% REALIZADO',
            valor: percentualDia === null
                ? '\u2014 %'
                : percentualDia.toLocaleString(
                    'pt-BR',
                    {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }
                  ) + '%'
        },
        {
            titulo: 'DIF. VALOR',
            valor: moeda(diferencaDia)
        }
    ];

    const canaisExibidos =
        abaAtiva === 'canais-dia'
            ? canaisDia
            : canaisMes;

    const indicadores = [
        {
        titulo: 'META VALOR',
        valor: metaValor === null
            ? 'R$ \u2014'
            : metaValor.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL'
            })
    },
        {
        titulo: 'TEND\u00caNCIA VALOR',
        valor: moeda(tendenciaValor)
    },
        {
        titulo: '% REALIZADO',
        valor: percentual === null
            ? '\u2014 %'
            : percentual.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }) + '%'
    },
        {
        titulo: 'DIF. VALOR',
        valor: moeda(diferenca)
    }
    ];

    return (
        <main className="fr-wrap">

            <header className="fr-header">
                <Image
                    src="/kidy-logo.png"
                    alt="Kidy"
                    width={135}
                    height={100}
                    style={{objectFit:'contain'}}
                />

                <h1>FATURAMENTO REALIZADO</h1>

                <Link href="/portal">
                    VOLTAR AO INICIO
                </Link>
            </header>

            
            <nav
                className="fr-navegacao"
                aria-label="Visoes de faturamento"
            >
                {[
                    ['total-mes', 'TOTAL M\u00caS'],
                    ['total-dia', 'TOTAL DIA'],
                    ['canais-mes', 'CANAIS M\u00caS'],
                    ['canais-dia', 'CANAIS DIA'],
                    ['pares-valores', 'PARES E VALORES']
                ].map(([id, nome]) => (
                    <button
                        key={id}
                        type="button"
                        aria-pressed={abaAtiva === id}
                        className={
                            'fr-aba ' +
                            (abaAtiva === id
                                ? 'fr-aba-ativa'
                                : '')
                        }
                        onClick={() => setAbaAtiva(id)}
                    >
                        {nome}
                    </button>
                ))}
            </nav>
<div className="fr-periodo">
                FATURAMENTO {competencia}
            </div>

            <div className="fr-titulo">
    {{
        'total-mes': 'FATURAMENTO TOTAL',
        'total-dia': 'FATURAMENTO ACUMULADO AT\u00c9 HOJE',
        'canais-mes': 'FATURAMENTO POR CANAL',
        'canais-dia': 'FATURAMENTO POR CANAL AT\u00c9 HOJE',
        'pares-valores': 'PARES E VALORES'
    }[abaAtiva]}
</div>

            
            {abaAtiva === 'total-mes' && (
                <section className="fr-grid">
                {indicadores.map(indicador => (
                    <article
                        className={
        'fr-card ' +
        (
            indicador.titulo === '% REALIZADO' &&
            percentual !== null
                ? percentual >= 100
                    ? 'fr-positivo'
                    : 'fr-negativo'
                : indicador.titulo === 'DIF. VALOR' &&
                  diferenca !== null
                    ? diferenca > 0
                        ? 'fr-positivo'
                        : diferenca < 0
                            ? 'fr-negativo'
                            : ''
                    : ''
        )
    }
                        key={indicador.titulo}
                    >
                        <h2>{indicador.titulo}</h2>
                        <strong>{indicador.valor}</strong>
                    </article>
                ))}
            </section>
            )}

            {abaAtiva === 'total-dia' && (
                <div>
                    <section className="fr-grid">
                {indicadoresDia.map(indicador => (
                    <article
                        className={
        'fr-card ' +
        (
            indicador.titulo === '% REALIZADO' &&
            percentualDia !== null
                ? percentualDia >= 100
                    ? 'fr-positivo'
                    : 'fr-negativo'
                : indicador.titulo === 'DIF. VALOR' &&
                  diferencaDia !== null
                    ? diferencaDia > 0
                        ? 'fr-positivo'
                        : diferencaDia < 0
                            ? 'fr-negativo'
                            : ''
                    : ''
        )
    }
                        key={indicador.titulo}
                    >
                        <h2>{indicador.titulo}</h2>
                        <strong>{indicador.valor}</strong>
                    </article>
                ))}
            </section>
                </div>
            )}

            {abaAtiva !== 'total-mes' &&
             abaAtiva !== 'total-dia' && (
                
    (abaAtiva === 'canais-mes' ||
      abaAtiva === 'canais-dia') ? (
        <div className="fr-canais">

            {canaisExibidos.length === 0 && (
                <div className="fr-em-desenvolvimento">
                    Dados dos canais indisponiveis.
                </div>
            )}

            {canaisExibidos.map(canal => {

                const indicadoresCanal = [
                    {
                        titulo: 'META VALOR',
                        valor: moeda(canal.meta)
                    },
                    {
                        titulo: 'TEND\u00caNCIA VALOR',
                        valor: moeda(canal.tendencia)
                    },
                    {
                        titulo: 'DIF. VALOR',
                        valor: moeda(canal.diferenca)
                    },
                    {
                        titulo: '% REALIZADO',
                        valor: canal.percentual === null
                            ? '\u2014 %'
                            : canal.percentual.toLocaleString(
                                'pt-BR',
                                {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2
                                }
                              ) + '%'
                    }
                ];

                return (
                    <section
                        key={canal.nome}
                        className="fr-canal"
                    >
                        <h2 className="fr-canal-titulo">
                            {canal.nome}
                        </h2>

                        <div className="fr-canal-grid-direto">
                {indicadoresCanal.map(indicador => (
                    <article
                        className={
        'fr-card ' +
        (
            indicador.titulo === '% REALIZADO' &&
            canal.percentual !== null
                ? canal.percentual >= 100
                    ? 'fr-positivo'
                    : 'fr-negativo'
                : indicador.titulo === 'DIF. VALOR' &&
                  canal.diferenca !== null
                    ? canal.diferenca > 0
                        ? 'fr-positivo'
                        : canal.diferenca < 0
                            ? 'fr-negativo'
                            : ''
                    : ''
        )
    }
                        key={indicador.titulo}
                    >
                        <h2>{indicador.titulo}</h2>
                        <strong>{indicador.valor}</strong>
                    </article>
                ))}
            </div>
                    </section>
                );
            })}
        </div>
    ) : (
        <div className="fr-em-desenvolvimento">
                    Indicadores em desenvolvimento.
                </div>
    )

            )}

            


            <style jsx>{`
                .fr-wrap {
                    max-width: 1380px;
                    margin: 0 auto;
                    padding: 18px;
                    background: #fff;
                    color: #161616;
                    min-height: 100vh;
                    font-family: Arial, sans-serif;
                }

                .fr-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 15px;
                    min-height: 105px;
                }

                .fr-header h1 {
                    color: #ff6b00;
                    font-size: 30px;
                    font-weight: 900;
                    text-align: center;
                    flex: 1;
                }

                .fr-header a {
                    border: 2px solid #ff6b00;
                    background: #caffc1;
                    color: #111;
                    padding: 10px;
                    font-size: 11px;
                    font-weight: 800;
                    text-decoration: none;
                    text-align: center;
                }

                .fr-titulo {
                    border: 3px solid #ff6b00;
                    border-radius: 10px;
                    text-align: center;
                    font-size: 30px;
                    font-weight: 900;
                    padding: 12px;
                    margin: 10px 0;
                }

                .fr-periodo {
                    background: #ff6b00;
                    color: white;
                    font-size: 32px;
                    font-weight: 900;
                    text-align: center;
                    padding: 15px;
                    border-radius: 8px;
                }

                .fr-grid {
                    display: grid;
                    grid-template-columns:
                        repeat(2, minmax(0, 1fr));
                    gap: 30px;
                    padding: 25px 35px;
                }

                .fr-card {
                    min-height: 220px;
                    border: 4px solid #ff6b00;
                    border-radius: 24px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 24px;
                    box-shadow: 0 3px 8px #0002;
                    padding: 20px;
                    text-align: center;
                }

                .fr-card.fr-positivo {
        background: #16803c;
        border-color: #16803c;
    }

    .fr-card.fr-negativo {
        background: #ffcdd2;
        border-color: #ff6b00;
    }

    .fr-card.fr-positivo h2,
    .fr-card.fr-positivo strong {
        color: #ffffff;
    }

    .fr-card.fr-negativo h2 {
        color: #b45309;
    }

    .fr-card.fr-negativo strong {
        color: #163b65;
    }

    
    .fr-navegacao {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 7px;
        margin: 12px 0 16px;
    }

    .fr-aba {
        border: 1px solid #d1d5db;
        border-radius: 24px;
        background: #ffffff;
        color: #163b65;
        font-size: 13px;
        font-weight: 800;
        padding: 9px 16px;
        cursor: pointer;
        transition: background .15s, color .15s;
    }

    .fr-aba:hover {
        border-color: #ff7000;
        background: #fff3e6;
    }

    .fr-aba.fr-aba-ativa {
        background: #ff7000;
        border-color: #ff7000;
        color: #ffffff;
    }

    .fr-em-desenvolvimento {
        padding: 40px 16px;
        text-align: center;
        color: #163b65;
    }


    .fr-canais {
        width: 100%;
    }

    .fr-canal {
        margin: 18px 0 24px;
    }

    .fr-canal-titulo {
        color: #ff7000;
        font-size: 22px;
        font-weight: 900;
        margin: 0 0 10px;
        text-align: left;
    }

    .fr-canal-grid > div {
        display: grid !important;
        grid-template-columns:
            repeat(4, minmax(0, 1fr)) !important;
        gap: 10px !important;
        padding: 0 !important;
        margin: 0 !important;
    }

    .fr-canais .fr-card {
        min-width: 0;
        min-height: 110px;
        padding: 10px 5px;
    }

    .fr-canais .fr-card h2 {
        font-size: clamp(11px, 1.3vw, 16px);
    }

    .fr-canais .fr-card strong {
        font-size: clamp(15px, 2vw, 23px);
        white-space: nowrap;
    }

    @media (max-width: 700px) {
        .fr-canal-grid > div {
            grid-template-columns:
                repeat(2, minmax(0, 1fr)) !important;
        }
    }

    @media (max-width: 360px) {
        .fr-canal-grid > div {
            grid-template-columns: 1fr !important;
        }
    }

.fr-card h2 {
                    color: #ff6b00;
                    font-size: clamp(18px, 3vw, 32px);
                    font-weight: 900;
                    margin: 0;
                }

                .fr-card strong {
                    font-size: clamp(26px, 4vw, 48px);
                    font-weight: 900;
                }

                @media(max-width: 700px) {
                    .fr-grid {
                        grid-template-columns: 1fr;
                        padding: 15px 0;
                        gap: 15px;
                    }

                    .fr-header {
                        flex-wrap: wrap;
                    }

                    .fr-header h1 {
                        font-size: 22px;
                    }

                    .fr-periodo {
                        font-size: 23px;
                    }

                    .fr-card {
                        min-height: 160px;
                    }
                }
            
    /* FR_CANAIS_COMPACTO */

    .fr-canais {
        width: 100%;
        padding: 0 !important;
        margin: 0 !important;
    }

    .fr-canais .fr-canal {
        margin: 5px 0 9px !important;
        padding: 0 !important;
    }

    .fr-canais .fr-canal-titulo {
        font-size: clamp(15px, 2.2vh, 21px) !important;
        line-height: 1.1 !important;
        margin: 0 0 5px !important;
        padding: 0 !important;
    }

    .fr-canais .fr-canal-grid > div {
        display: grid !important;
        grid-template-columns:
            repeat(4, minmax(0, 1fr)) !important;
        gap: 7px !important;
        margin: 0 !important;
        padding: 0 !important;
    }

    .fr-canais .fr-card {
        box-sizing: border-box;
        min-width: 0 !important;
        min-height: 0 !important;
        height: clamp(64px, 12vh, 105px) !important;
        padding: 6px 3px !important;
        margin: 0 !important;
        gap: 5px !important;
        justify-content: center !important;
    }

    .fr-canais .fr-card h2 {
        font-size: clamp(10px, 1.7vh, 15px) !important;
        line-height: 1.1 !important;
        margin: 0 !important;
        padding: 0 !important;
    }

    .fr-canais .fr-card strong {
        font-size: clamp(15px, 2.8vh, 24px) !important;
        line-height: 1.15 !important;
        margin: 0 !important;
        padding: 0 !important;
        white-space: nowrap !important;
    }

    @media (max-height: 800px) and (min-width: 701px) {

        .fr-canais .fr-card {
            height: clamp(55px, 10vh, 80px) !important;
        }

        .fr-canais .fr-canal {
            margin: 3px 0 6px !important;
        }

        .fr-canais .fr-canal-titulo {
            font-size: 16px !important;
        }
    }

    @media (max-width: 700px) {

        .fr-canais .fr-canal-grid > div {
            grid-template-columns:
                repeat(2, minmax(0, 1fr)) !important;
        }

        .fr-canais .fr-card {
            height: 85px !important;
        }
    }


    /* FR_GRID_QUATRO_COLUNAS_FINAL */

    @media (min-width: 701px) {

        .fr-canais :global(.fr-canal-grid) {
            display: grid !important;
            grid-template-columns:
                repeat(4, minmax(0, 1fr)) !important;
            gap: 8px !important;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
        }

        .fr-canais :global(.fr-canal-grid > div:not(.fr-card)) {
            display: contents !important;
        }

        .fr-canais :global(.fr-card) {
            grid-column: auto !important;
            grid-row: auto !important;
            width: 100% !important;
            max-width: none !important;
            min-width: 0 !important;
            min-height: 0 !important;
            height: clamp(65px, 11vh, 95px) !important;
            box-sizing: border-box !important;
            margin: 0 !important;
            padding: 5px 3px !important;
        }

        .fr-canais :global(.fr-card h2) {
            font-size: 12px !important;
            margin: 0 !important;
        }

        .fr-canais :global(.fr-card strong) {
            font-size: clamp(14px, 1.5vw, 21px) !important;
            margin: 0 !important;
            white-space: nowrap !important;
        }

        .fr-canais :global(.fr-canal) {
            margin: 4px 0 9px !important;
        }

        .fr-canais :global(.fr-canal-titulo) {
            margin: 0 0 5px !important;
            font-size: 16px !important;
        }
    }


    /* FR_CANAIS_GRID_INDEPENDENTE */

    .fr-canais {
        display: block !important;
        width: 100% !important;
    }

    .fr-canal {
        display: block !important;
        width: 100% !important;
        margin: 5px 0 10px !important;
    }

    .fr-canal-grid-direto {
        display: grid !important;
        grid-template-columns:
            repeat(4, minmax(0, 1fr)) !important;
        gap: 8px !important;
        width: 100% !important;
        padding: 0 !important;
        margin: 0 !important;
        box-sizing: border-box !important;
    }

    .fr-canal-grid-direto > .fr-card {
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;
        min-height: 0 !important;
        height: 85px !important;
        grid-column: auto !important;
        grid-row: auto !important;
        margin: 0 !important;
        padding: 8px 4px !important;
        box-sizing: border-box !important;
        justify-content: center !important;
    }

    .fr-canal-grid-direto .fr-card h2 {
        font-size: 12px !important;
        line-height: 1.2 !important;
        margin: 0 !important;
        white-space: nowrap !important;
    }

    .fr-canal-grid-direto .fr-card strong {
        font-size: clamp(12px, 1.4vw, 21px) !important;
        line-height: 1.2 !important;
        white-space: nowrap !important;
        margin: 6px 0 0 !important;
    }

    .fr-canal-titulo {
        font-size: 16px !important;
        margin: 0 0 5px !important;
    }

    @media (max-height: 800px) {
        .fr-canal-grid-direto > .fr-card {
            height: 70px !important;
        }
    }

    @media (max-width: 700px) {
        .fr-canal-grid-direto {
            grid-template-columns:
                repeat(2, minmax(0, 1fr)) !important;
        }
    }
`}</style>

        </main>
    );
}