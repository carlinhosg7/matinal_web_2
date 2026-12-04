import JSZip from 'jszip';
import type { carregarPlanejamentoMI } from '../../lib/planejamento-mi';
type Dados = Awaited<ReturnType<typeof carregarPlanejamentoMI>>;
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG = 'http://schemas.openxmlformats.org/package/2006/relationships';
const xml = (s:string) => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s;
const escape = (s:string) => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const estilos = xml(`<styleSheet xmlns="${NS}"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;R$&quot; #,##0"/><numFmt numFmtId="165" formatCode="0.0%"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE95408"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFCE4D6"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1"/><xf numFmtId="165" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
function planilha(m:Dados['faturamento']){
 const rows:(string|number|null)[][]=[['Canal','Jan','Fev','Mar','Abr','Mai','Jun','1º sem.','% do total'],...m.linhas.map(r=>[r.canal,...r.meses,r.semestre,r.percentual]),['TOTAL MI',...m.meses,m.semestre,m.semestre?1:0]];
 const body=rows.map((row,i)=>`<row r="${i+1}">${row.map((v,j)=>{
  const ref=String.fromCharCode(65+j)+(i+1);
  const style=i===0?1:i===rows.length-1?(j===0?4:j===8?6:5):j===0?0:j===8?3:2;
  if(v===null)return `<c r="${ref}" s="${style}"/>`;
  if(typeof v==='number'){if(!Number.isFinite(v))throw Error('Valor inválido em '+ref);return `<c r="${ref}" s="${style}"><v>${v}</v></c>`;}
  return `<c r="${ref}" s="${style}" t="inlineStr"><is><t>${escape(v)}</t></is></c>`;
 }).join('')}</row>`).join('');
 return xml(`<worksheet xmlns="${NS}"><dimension ref="A1:I${rows.length}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols><col min="1" max="1" width="25" customWidth="1"/><col min="2" max="8" width="19" customWidth="1"/><col min="9" max="9" width="15" customWidth="1"/></cols><sheetData>${body}</sheetData></worksheet>`);
}
export async function exportarPlanejamentoMI(dados:Dados){
 const zip=new JSZip();
 zip.file('[Content_Types].xml',xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'));
 zip.file('_rels/.rels',xml(`<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`));
 zip.file('xl/workbook.xml',xml(`<workbook xmlns="${NS}" xmlns:r="${REL}"><bookViews><workbookView/></bookViews><sheets><sheet name="Faturamento 2027" sheetId="1" r:id="rId1"/><sheet name="Entrada 2027" sheetId="2" r:id="rId2"/></sheets></workbook>`));
 zip.file('xl/_rels/workbook.xml.rels',xml(`<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${REL}/styles" Target="styles.xml"/></Relationships>`));
 zip.file('xl/styles.xml',estilos);
 zip.file('xl/worksheets/sheet1.xml',planilha(dados.faturamento));
 zip.file('xl/worksheets/sheet2.xml',planilha(dados.entrada));
 const blob=await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',compression:'DEFLATE'});
 const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='Planejamento_Mercado_Interno_2027.xlsx';document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),10000);
}
