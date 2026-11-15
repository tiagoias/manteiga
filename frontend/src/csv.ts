import Papa from "papaparse";

// Lê o ficheiro e devolve uma tabela (linhas × colunas).
// Alguns bancos exportam em Windows-1252; se não for UTF-8 válido, usamos esse.
export async function lerCsv(ficheiro: File): Promise<string[][]> {
  const bytes = await ficheiro.arrayBuffer();
  let texto: string;
  try {
    texto = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    texto = new TextDecoder("windows-1252").decode(bytes);
  }
  texto = texto.replace(/^\uFEFF/, "");

  const resultado = Papa.parse<string[]>(texto, { skipEmptyLines: true });
  return resultado.data.map((linha) => linha.map((c) => c.trim()));
}

// Muitos bancos põem linhas de informação antes da tabela.
// Aqui assumimos que o cabeçalho é a primeira linha com 3 ou mais células preenchidas.
export function detetarCabecalho(linhas: string[][]): number {
  const i = linhas.findIndex((l) => l.filter((c) => c !== "").length >= 3);
  return i === -1 ? 0 : i;
}

// "15-11-2026", "15/11/2026", "15.11.2026" ou "2026-11-15" -> "2026-11-15"
export function lerData(texto: string): string | null {
  const t = texto.trim();
  let ano: string, mes: string, dia: string;

  const iso = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const pt = t.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);

  if (iso) {
    [, ano, mes, dia] = iso;
  } else if (pt) {
    [, dia, mes, ano] = pt;
    dia = dia.padStart(2, "0");
    mes = mes.padStart(2, "0");
  } else {
    return null;
  }

  // confirma que a data existe (ex.: recusa 31/02)
  const d = new Date(Number(ano), Number(mes) - 1, Number(dia));
  if (
    d.getFullYear() !== Number(ano) ||
    d.getMonth() !== Number(mes) - 1 ||
    d.getDate() !== Number(dia)
  ) {
    return null;
  }
  return `${ano}-${mes}-${dia}`;
}

// "-1.234,56 €" -> -123456 (cêntimos). Devolve null se não for um valor.
export function lerValor(texto: string): number | null {
  let t = texto.replace(/[^\d.,\-+]/g, "");
  if (t === "") return null;

  const negativo = t.includes("-");
  t = t.replace(/[-+]/g, "");

  const ultimaVirgula = t.lastIndexOf(",");
  const ultimoPonto = t.lastIndexOf(".");

  if (ultimaVirgula !== -1 && ultimoPonto !== -1) {
    // tem os dois: o que vem por último é o separador decimal
    if (ultimaVirgula > ultimoPonto) t = t.replace(/\./g, "").replace(",", ".");
    else t = t.replace(/,/g, "");
  } else if (ultimaVirgula !== -1) {
    t = t.replace(",", ".");
  } else if (ultimoPonto !== -1) {
    // "1.234" são milhares; "12.50" é decimal
    if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  }

  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const centimos = Math.round(parseFloat(t) * 100);
  return negativo ? -centimos : centimos;
}
