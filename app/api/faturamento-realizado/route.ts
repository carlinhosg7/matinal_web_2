
import { NextResponse } from 'next/server';
import { abrirDrive } from '../../../lib/drive-source';
import * as XLSX from 'xlsx';
import { existsSync, readFileSync } from 'node:fs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const arquivoLocal =
            'I:/Meu Drive/Dados Matinal/DADOS_3/META FATURAMENTO.XLSX';

        const wb =
            process.env.NODE_ENV === 'development' &&
            existsSync(arquivoLocal)
                ? XLSX.read(readFileSync(arquivoLocal), { type: 'buffer' })
                : await abrirDrive('META FATURAMENTO.XLSX');

        console.log('[FR] META CARREGADA:', wb.SheetNames);

        const aba = wb.Sheets['Meta'];

        if (!aba) {
            throw new Error('Aba Meta nao encontrada.');
        }

        const rotulo = String(aba['A10']?.v ?? '')
            .trim().toUpperCase();

        if (rotulo !== 'TOTAL') {
            throw new Error('Linha TOTAL nao encontrada em A10.');
        }

        const metaValor = aba['C10']?.v;

        if (
            typeof metaValor !== 'number' ||
            !Number.isFinite(metaValor) ||
            metaValor <= 0
        ) {
            throw new Error('Meta invalida na celula C10.');
        }

        
        const arquivoTendencia =
            'TENDENCIA  DE FATURAMENTO.xlsx';

        const caminhoTendencia =
            'I:/Meu Drive/Dados Matinal/DADOS_2/' +
            arquivoTendencia;

        const wbTendencia =
            process.env.NODE_ENV === 'development' &&
            existsSync(caminhoTendencia)
                ? XLSX.read(readFileSync(caminhoTendencia), { type: 'buffer' })
                : await abrirDrive(arquivoTendencia);

        console.log('[FR] TENDENCIA CARREGADA:', wbTendencia.SheetNames);

        const abaTendencia =
            wbTendencia.Sheets['TENDENCIA MES'];

        if (!abaTendencia) {
            throw new Error('Aba TENDENCIA MES ausente.');
        }

        const linhasTendencia =
            XLSX.utils.sheet_to_json<unknown[]>(
                abaTendencia,
                {header: 1, raw: true, defval: ''}
            );

        const cabecalho =
            (linhasTendencia[2] || []).map(
                v => String(v).trim().toLowerCase()
            );

        const idxMes =
            cabecalho.indexOf('mes entrega');

        const idxValor =
            cabecalho.indexOf('vlr venda');

        if (idxMes < 0 || idxValor < 0) {
            throw new Error('Colunas de tendencia ausentes.');
        }

        const mesAtual = new Date()
            .toLocaleDateString('pt-BR', {
                month: 'long',
                timeZone: 'America/Sao_Paulo'
            })
            .toLowerCase();

        const registrosTendencia =
            linhasTendencia.slice(3).filter(r =>
                String(r[idxMes])
                    .trim()
                    .toLowerCase() === mesAtual
            );

        if (!registrosTendencia.length) {
            throw new Error(
                'Tendencia indisponivel para ' + mesAtual
            );
        }

        let tendenciaValor =
            registrosTendencia.reduce((soma, r) => {
                const valor = r[idxValor];

                if (
                    typeof valor !== 'number' ||
                    !Number.isFinite(valor)
                ) {
                    throw new Error('Valor de tendencia invalido.');
                }

                return soma + valor;
            }, 0);

        console.log('[FR] RESULTADO:', {
            metaValor,
            tendenciaValor
        });

        
        // CALENDARIO COMERCIAL DE DEZEMBRO 2026

        const agora = new Date();

        const hoje = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Sao_Paulo',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(agora);

        const diasComerciais = [
            '2026-12-01',
            '2026-12-02',
            '2026-12-03',
            '2026-12-04',
            '2026-12-07',
            '2026-12-08',
            '2026-12-09',
            '2026-12-10',
            '2026-12-11',
            '2026-12-14',
            '2026-12-15',
            '2026-12-16',
            '2026-12-17'
        ];

        const diasUteisTotal = diasComerciais.length;

        const competenciaValida =
            hoje.startsWith('2026-12');

        const diasUteisDecorridos = competenciaValida
            ? diasComerciais.filter(d => d <= hoje).length
            : null;

        const metaAcumulada =
            diasUteisDecorridos === null
                ? null
                : (metaValor / diasUteisTotal) *
                  diasUteisDecorridos;

        // TENDENCIA ATE HOJE

        const abaDia =
            wbTendencia.Sheets['TENDENCIA DIA'];

        let tendenciaAcumulada: number | null = null;

        if (abaDia && competenciaValida) {

            const linhasDia =
                XLSX.utils.sheet_to_json<unknown[]>(
                    abaDia,
                    {header: 1, raw: true, defval: ''}
                );

            const cabDia = (linhasDia[2] || [])
                .map(v => String(v).trim().toLowerCase());

            const idxData = cabDia.indexOf('data entrega');
            const idxVlr = cabDia.indexOf('vlr venda');

            if (idxData < 0 || idxVlr < 0) {
                throw new Error(
                    'Colunas da tendencia diaria ausentes.'
                );
            }

            function dataISO(valor: unknown): string | null {

                
                // FR_DATAS_REMOTAS_FINAL
                if (valor instanceof Date) {
                    valor =
                        (valor.getTime() -
                        (!!wbTendencia.Workbook?.WBProps?.date1904
                            ? Date.UTC(1904, 0, 1)
                            : Date.UTC(1899, 11, 30)))
                        / 86400000;
                }

                if (typeof valor === 'number') {

                    const data = XLSX.SSF.parse_date_code(
                        valor,
                        {
                            date1904:
                                !!wbTendencia.Workbook
                                    ?.WBProps?.date1904
                        }
                    );

                    if (!data) return null;

                    return String(data.y) + '-' +
                        String(data.m).padStart(2, '0') + '-' +
                        String(data.d).padStart(2, '0');
                }

                const texto = String(valor).trim();

                const br = texto.match(
                    /^(\d{2})\/(\d{2})\/(\d{4})$/
                );

                if (br) {
                    return br[3] + '-' + br[2] + '-' + br[1];
                }

                if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
                    return texto;
                }

                return null;
            }

            tendenciaAcumulada = 0;

            for (const linha of linhasDia.slice(3)) {

                if (
                    String(linha[0]).trim().toLowerCase()
                        === 'total geral'
                ) {
                    continue;
                }

                const data = dataISO(linha[idxData]);

                if (!data) continue;

                if (
                    !data.startsWith(hoje.slice(0, 7)) ||
                    data > hoje
                ) {
                    continue;
                }

                const valor = linha[idxVlr];

                if (
                    typeof valor !== 'number' ||
                    !Number.isFinite(valor)
                ) {
                    throw new Error(
                        'Valor invalido na tendencia diaria.'
                    );
                }

                tendenciaAcumulada += valor;
            }
        }

        console.log('[FR ACUMULADO]', {
            hoje,
            diasUteisTotal,
            diasUteisDecorridos,
            metaAcumulada,
            tendenciaAcumulada
        });

        
        const normalizarCanal = (valor: unknown) =>
            String(valor ?? '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-zA-Z0-9]/g, '')
                .toUpperCase();

        function classificarCanal(valor: unknown) {

            const s = normalizarCanal(valor);

            if (
                s === 'EXPORTACAO' ||
                s === 'EXPORT' ||
                s === 'MERCADOEXTERNO'
            ) return 'EXPORTACAO';

            if (s === 'ECOMMERCE') {
                return 'ECOMMERCE';
            }

            return 'MI';
        }

        // METAS POR CANAL

        const linhasMeta =
            XLSX.utils.sheet_to_json<unknown[]>(
                aba,
                {header: 1, raw: true, defval: ''}
            );

        function obterMetaCanal(rotulo: string) {

            const registros = linhasMeta.filter(
                r => normalizarCanal(r[0]) === rotulo
            );

            if (registros.length !== 1) {
                throw new Error(
                    'Meta ausente ou duplicada: ' + rotulo
                );
            }

            const valor = registros[0][2];

            if (
                typeof valor !== 'number' ||
                !Number.isFinite(valor) ||
                valor < 0
            ) {
                throw new Error('Meta invalida: ' + rotulo);
            }

            return valor;
        }

        const metaExportacao =
            obterMetaCanal('EXPORTACAO');

        const metaEcommerce =
            obterMetaCanal('ECOMMERCE');

        const metaMI =
            metaValor - metaExportacao - metaEcommerce;

        if (metaMI < 0) {
            throw new Error('Meta MI negativa.');
        }

        // TENDENCIA POR CANAL

        const idxSupervisor =
            cabecalho.indexOf('supervisor');

        if (idxSupervisor < 0) {
            throw new Error('Coluna Supervisor ausente.');
        }

        const totaisCanal = {
            MI: 0,
            EXPORTACAO: 0,
            ECOMMERCE: 0
        };

        for (const registro of registrosTendencia) {

            const supervisor = registro[idxSupervisor];

            if (
                normalizarCanal(supervisor)
                    === 'TOTALGERAL'
            ) continue;

            const canal = classificarCanal(supervisor);
            const valor = registro[idxValor];

            if (
                typeof valor !== 'number' ||
                !Number.isFinite(valor)
            ) {
                throw new Error('Tendencia de canal invalida.');
            }

            totaisCanal[canal] += valor;
        }

        
        // FR_TENDENCIA_MAIS_REALIZADO

        const nomeControle =
            'FATURAMENTO CONTROLE.xlsx';

        const caminhoControle =
            'I:/Meu Drive/Dados Matinal/' +
            nomeControle;

        const wbControle =
            process.env.NODE_ENV === 'development' &&
            existsSync(caminhoControle)
                ? XLSX.read(
                    readFileSync(caminhoControle),
                    {type: 'buffer'}
                  )
                : await abrirDrive(nomeControle);

        const abaControle =
            wbControle.Sheets['FATURAMENTO CONTROLE'];

        if (!abaControle) {
            throw new Error(
                'Aba FATURAMENTO CONTROLE ausente.'
            );
        }

        const linhasControle =
            XLSX.utils.sheet_to_json<unknown[]>(
                abaControle,
                {
                    header: 1,
                    raw: true,
                    defval: ''
                }
            );

        const cabControle =
            (linhasControle[2] || [])
                .map(normalizarCanal);

        const colData =
            cabControle.indexOf('DATAEMISSAO');

        const colCodSup =
            cabControle.indexOf('CODIGOSUPERVISOR');

        const colSupervisor =
            cabControle.indexOf('SUPERVISOR');

        const colFaturado =
            cabControle.indexOf('VLRFATURADO');

        if (
            colData < 0 ||
            colCodSup < 0 ||
            colSupervisor < 0 ||
            colFaturado < 0
        ) {
            throw new Error(
                'Colunas de faturamento ausentes.'
            );
        }

        const partesHojeFR =
            new Intl.DateTimeFormat('en-CA', {
                timeZone: 'America/Sao_Paulo',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            }).formatToParts(new Date());

        const parteFR = (tipo: string) =>
            partesHojeFR.find(
                p => p.type === tipo
            )?.value || '';

        const dataHojeFR =
            parteFR('year') + '-' +
            parteFR('month') + '-' +
            parteFR('day');

        const competenciaFR =
            dataHojeFR.slice(0, 7);

        function dataEmissaoISO(
            valor: unknown
        ): string | null {

            if (valor instanceof Date) {

                if (!Number.isFinite(valor.getTime())) {
                    return null;
                }

                return valor.toISOString().slice(0, 10);
            }

            if (typeof valor === 'number') {

                const data =
                    XLSX.SSF.parse_date_code(
                        valor,
                        {
                            date1904:
                                !!wbControle.Workbook
                                    ?.WBProps?.date1904
                        }
                    );

                if (!data) return null;

                return String(data.y) + '-' +
                    String(data.m).padStart(2, '0') + '-' +
                    String(data.d).padStart(2, '0');
            }

            const texto = String(valor).trim();

            const br = texto.match(
                /^(\d{2})\/(\d{2})\/(\d{4})$/
            );

            if (br) {
                return br[3] + '-' +
                       br[2] + '-' +
                       br[1];
            }

            if (
                /^\d{4}-\d{2}-\d{2}$/.test(texto)
            ) {
                return texto;
            }

            return null;
        }

        const realizadoCanal = {
            MI: 0,
            EXPORTACAO: 0,
            ECOMMERCE: 0
        };

        let registrosRealizado = 0;
        let registrosCompetencia = 0;

        for (
            const linha of linhasControle.slice(3)
        ) {

            const supervisor = linha[colSupervisor];

            if (
                normalizarCanal(linha[colData])
                    === 'TOTALGERAL' ||
                normalizarCanal(supervisor)
                    === 'TOTALGERAL'
            ) continue;

            if (
                linha.every(
                    v => v === '' || v == null
                )
            ) continue;

            const data =
                dataEmissaoISO(linha[colData]);

            if (!data) {
                throw new Error(
                    'Data de faturamento invalida.'
                );
            }

            if (
                !data.startsWith(competenciaFR)
            ) continue;

            registrosCompetencia++;

            if (data > dataHojeFR) continue;

            const valor = linha[colFaturado];

            if (
                typeof valor !== 'number' ||
                !Number.isFinite(valor)
            ) {
                throw new Error(
                    'Valor faturado invalido.'
                );
            }

            const codigoSupervisor =
                String(linha[colCodSup]).trim();

            const canal =
                codigoSupervisor === '9901'
                    ? 'EXPORTACAO'
                    : codigoSupervisor === '9900'
                        ? 'ECOMMERCE'
                        : classificarCanal(supervisor);

            realizadoCanal[canal] += valor;

            registrosRealizado++;
        }

        // Evitar tratar uma planilha de outro mes
        // como faturamento realizado igual a zero.

        if (registrosCompetencia === 0) {

            const meses = [
                'janeiro','fevereiro','marco','abril',
                'maio','junho','julho','agosto',
                'setembro','outubro','novembro',
                'dezembro'
            ];

            const descricao =
                String(linhasControle[1]?.[0] ?? '');

            const periodo = descricao.match(
                /Data Emissao:\s*(\d{2}\/\d{2}\/\d{4})\s*[^\d]+\s*(\d{2}\/\d{2}\/\d{4})/i
            );

            const inicioPeriodo = periodo
                ? dataEmissaoISO(periodo[1])
                : null;

            const fimPeriodo = periodo
                ? dataEmissaoISO(periodo[2])
                : null;

            if (
                !inicioPeriodo ||
                !fimPeriodo ||
                !inicioPeriodo.startsWith(competenciaFR) ||
                !fimPeriodo.startsWith(competenciaFR)
            ) {
                throw new Error(
                    'Controle de faturamento fora da competencia.'
                );
            }
        }

        const realizadoTotal =
            realizadoCanal.MI +
            realizadoCanal.EXPORTACAO +
            realizadoCanal.ECOMMERCE;

        // Guardar tendencia original para auditoria.

        const tendenciaCarteiraMes =
            tendenciaValor;

        const tendenciaCarteiraDia =
            tendenciaAcumulada;

        // TOTAL MES

        tendenciaValor += realizadoTotal;

        // TOTAL DIA

        if (tendenciaAcumulada !== null) {
            tendenciaAcumulada += realizadoTotal;
        }

        // CANAIS MES

        totaisCanal.MI += realizadoCanal.MI;

        totaisCanal.EXPORTACAO +=
            realizadoCanal.EXPORTACAO;

        totaisCanal.ECOMMERCE +=
            realizadoCanal.ECOMMERCE;

        console.log('[FR REALIZADO]', {
            competencia: competenciaFR,
            data: dataHojeFR,
            registrosRealizado,
            tendenciaCarteiraMes,
            tendenciaCarteiraDia,
            realizadoTotal,
            tendenciaFinalMes: tendenciaValor,
            tendenciaFinalDia: tendenciaAcumulada
        });

        console.table(realizadoCanal);

        const montarCanal = (
            nome: string,
            meta: number,
            tendencia: number
        ) => ({
            nome,
            meta,
            tendencia,
            diferenca: tendencia - meta,
            percentual: meta > 0
                ? tendencia / meta * 100
                : null
        });

        const canaisMes = [
            montarCanal(
                'MERCADO INTERNO',
                metaMI,
                totaisCanal.MI
            ),
            montarCanal(
                'EXPORTA\u00c7\u00c3O',
                metaExportacao,
                totaisCanal.EXPORTACAO
            ),
            montarCanal(
                'E-COMMERCE',
                metaEcommerce,
                totaisCanal.ECOMMERCE
            )
        ];

        // VALIDAR CONSISTENCIA COM O FAT TOTAL

        const somaMetas = canaisMes.reduce(
            (s, c) => s + c.meta, 0
        );

        const somaTendencias = canaisMes.reduce(
            (s, c) => s + c.tendencia, 0
        );

        if (
            Math.abs(somaMetas - metaValor) > 0.01 ||
            Math.abs(somaTendencias - tendenciaValor) > 0.01
        ) {
            throw new Error(
                'Divergencia entre canais e faturamento total.'
            );
        }

        console.table(canaisMes);

        
        // CANAIS DIA

        let canaisDia: typeof canaisMes = [];

        if (
            diasUteisDecorridos !== null &&
            metaAcumulada !== null &&
            tendenciaAcumulada !== null &&
            diasUteisTotal > 0
        ) {

            const planilhaDia =
                wbTendencia.Sheets['TENDENCIA DIA'];

            if (!planilhaDia) {
                throw new Error(
                    'Aba TENDENCIA DIA ausente.'
                );
            }

            const registrosDia =
                XLSX.utils.sheet_to_json<unknown[]>(
                    planilhaDia,
                    {
                        header: 1,
                        raw: true,
                        defval: ''
                    }
                );

            const cabCanalDia =
                (registrosDia[2] || [])
                    .map(normalizarCanal);

            const posSupervisor =
                cabCanalDia.indexOf('SUPERVISOR');

            const posData =
                cabCanalDia.indexOf('DATAENTREGA');

            const posValor =
                cabCanalDia.indexOf('VLRVENDA');

            if (
                posSupervisor < 0 ||
                posData < 0 ||
                posValor < 0
            ) {
                throw new Error(
                    'Colunas de CANAIS DIA ausentes.'
                );
            }

            const totaisDia = {
                MI: 0,
                EXPORTACAO: 0,
                ECOMMERCE: 0
            };

            function converterDataCanal(
                valor: unknown
            ): string | null {

                
                // FR_DATAS_REMOTAS_FINAL
                if (valor instanceof Date) {
                    valor =
                        (valor.getTime() -
                        (!!wbTendencia.Workbook?.WBProps?.date1904
                            ? Date.UTC(1904, 0, 1)
                            : Date.UTC(1899, 11, 30)))
                        / 86400000;
                }

                if (typeof valor === 'number') {

                    const dt =
                        XLSX.SSF.parse_date_code(
                            valor,
                            {
                                date1904:
                                    !!wbTendencia.Workbook
                                        ?.WBProps?.date1904
                            }
                        );

                    if (!dt) return null;

                    return String(dt.y) + '-' +
                        String(dt.m).padStart(2, '0') + '-' +
                        String(dt.d).padStart(2, '0');
                }

                const texto = String(valor).trim();

                const br = texto.match(
                    /^(\d{2})\/(\d{2})\/(\d{4})$/
                );

                if (br) {
                    return br[3] + '-' +
                           br[2] + '-' +
                           br[1];
                }

                if (
                    /^\d{4}-\d{2}-\d{2}$/.test(texto)
                ) {
                    return texto;
                }

                return null;
            }

            for (
                const linha of registrosDia.slice(3)
            ) {

                const supervisor =
                    linha[posSupervisor];

                if (
                    normalizarCanal(supervisor)
                        === 'TOTALGERAL'
                ) continue;

                const data =
                    converterDataCanal(linha[posData]);

                if (!data) {

                    if (
                        linha[posValor] !== '' &&
                        linha[posValor] != null
                    ) {
                        throw new Error(
                            'Data invalida em CANAIS DIA.'
                        );
                    }

                    continue;
                }

                // MES ATUAL E ACUMULADO ATE HOJE

                if (
                    !data.startsWith(hoje.slice(0, 7)) ||
                    data > hoje
                ) continue;

                const valor = linha[posValor];

                if (
                    typeof valor !== 'number' ||
                    !Number.isFinite(valor)
                ) {
                    throw new Error(
                        'Valor invalido em CANAIS DIA.'
                    );
                }

                const canal =
                    classificarCanal(supervisor);

                totaisDia[canal] += valor;
            }

            // SOMAR FATURAMENTO REALIZADO POR CANAL

            totaisDia.MI += realizadoCanal.MI;

            totaisDia.EXPORTACAO +=
                realizadoCanal.EXPORTACAO;

            totaisDia.ECOMMERCE +=
                realizadoCanal.ECOMMERCE;

            // META PROPORCIONAL AOS DIAS UTEIS

            const fator =
                diasUteisDecorridos / diasUteisTotal;

            canaisDia = [
                montarCanal(
                    'MERCADO INTERNO',
                    metaMI * fator,
                    totaisDia.MI
                ),
                montarCanal(
                    'EXPORTA\u00c7\u00c3O',
                    metaExportacao * fator,
                    totaisDia.EXPORTACAO
                ),
                montarCanal(
                    'E-COMMERCE',
                    metaEcommerce * fator,
                    totaisDia.ECOMMERCE
                )
            ];

            // RECONCILIACAO COM TOTAL DIA

            const somaMetasDia =
                canaisDia.reduce(
                    (s, c) => s + c.meta, 0
                );

            const somaTendenciasDia =
                canaisDia.reduce(
                    (s, c) => s + c.tendencia, 0
                );

            if (
                Math.abs(
                    somaMetasDia - metaAcumulada
                ) > 0.01 ||
                Math.abs(
                    somaTendenciasDia -
                    tendenciaAcumulada
                ) > 0.01
            ) {
                throw new Error(
                    'Divergencia entre CANAIS DIA e TOTAL DIA.'
                );
            }
        }

        console.log('[CANAIS DIA]', {
            hoje,
            diasUteisDecorridos,
            diasUteisTotal
        });

        console.table(canaisDia);

        return NextResponse.json({
            realizadoTotal,
            realizadoCanal,
            tendenciaCarteiraMes,
            tendenciaCarteiraDia,
            canaisDia,
            canaisMes,

            metaValor,

            tendenciaValor,
            diasUteisTotal,
            diasUteisDecorridos,
            metaAcumulada,
            tendenciaAcumulada
        });



    } catch (erro) {
        console.error('[FATURAMENTO REALIZADO]', erro);

        return NextResponse.json(
            {
        erro: 'Falha ao carregar dados de faturamento.',
        ...(process.env.NODE_ENV === 'development'
            ? {
                detalhe: erro instanceof Error
                    ? erro.message
                    : String(erro)
              }
            : {})
    },
            { status: 500 }
        );
    }
}
