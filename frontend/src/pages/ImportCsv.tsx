import { useMemo, useState, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import {
  importTransactions,
  type ImportResult,
  type TransactionImportItem,
} from "../api";
import { detetarCabecalho, lerCsv, lerData, lerValor } from "../csv";
import { formatarEuros } from "../dinheiro";

interface SeletorProps {
  rotulo: string;
  valor: string;
  onChange: (v: string) => void;
  nomes: string[];
}

function SeletorColuna({ rotulo, valor, onChange, nomes }: SeletorProps) {
  return (
    <label>
      {rotulo}
      <select value={valor} onChange={(e) => onChange(e.target.value)}>
        <option value="">— escolher —</option>
        {nomes.map((nome, i) => (
          <option key={i} value={i}>
            {nome || `Coluna ${i + 1}`}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function ImportCsv() {
  const [linhas, setLinhas] = useState<string[][] | null>(null);
  const [nomeFicheiro, setNomeFicheiro] = useState("");
  const [cabecalho, setCabecalho] = useState(0); // índice da linha do cabeçalho
  const [modo, setModo] = useState<"uma" | "duas">("uma");
  const [colData, setColData] = useState("");
  const [colDescricao, setColDescricao] = useState("");
  const [colValor, setColValor] = useState("");
  const [colDebito, setColDebito] = useState("");
  const [colCredito, setColCredito] = useState("");
  const [inverter, setInverter] = useState(false);
  const [erro, setErro] = useState("");
  const [aImportar, setAImportar] = useState(false);
  const [resultado, setResultado] = useState<ImportResult | null>(null);

  // Define a linha do cabeçalho e tenta adivinhar as colunas pelos nomes.
  function escolherCabecalho(todas: string[][], idx: number) {
    setCabecalho(idx);
    const nomes = todas[idx] ?? [];
    const achar = (re: RegExp) => {
      const i = nomes.findIndex((n) => re.test(n));
      return i === -1 ? "" : String(i);
    };
    const valor = achar(/valor|montante|quantia/i);
    const debito = achar(/d[ée]bito/i);
    const credito = achar(/cr[ée]dito/i);

    setColData(achar(/data/i));
    setColDescricao(achar(/descri|movimento|designa|detalhe/i));
    setColValor(valor);
    setColDebito(debito);
    setColCredito(credito);
    setModo(debito !== "" && credito !== "" && valor === "" ? "duas" : "uma");
  }

  async function aoEscolherFicheiro(e: ChangeEvent<HTMLInputElement>) {
    const ficheiro = e.target.files?.[0];
    if (!ficheiro) return;
    setErro("");
    setResultado(null);
    try {
      const todas = await lerCsv(ficheiro);
      if (todas.length < 2) {
        setErro("O ficheiro parece estar vazio.");
        return;
      }
      setLinhas(todas);
      setNomeFicheiro(ficheiro.name);
      escolherCabecalho(todas, detetarCabecalho(todas));
    } catch {
      setErro("Não consegui ler o ficheiro.");
    }
  }

  // Converte as linhas do ficheiro em movimentos, com as colunas escolhidas.
  const { validos, ignoradas } = useMemo(() => {
    const lista: TransactionImportItem[] = [];
    let puladas = 0;
    if (!linhas) return { validos: lista, ignoradas: puladas };

    const celula = (linha: string[], col: string) =>
      col === "" ? "" : (linha[Number(col)] ?? "");

    for (const linha of linhas.slice(cabecalho + 1)) {
      const data = lerData(celula(linha, colData));

      let valor: number | null = null;
      if (modo === "uma") {
        valor = lerValor(celula(linha, colValor));
      } else {
        const deb = lerValor(celula(linha, colDebito));
        const cred = lerValor(celula(linha, colCredito));
        if (deb) valor = -Math.abs(deb);
        else if (cred) valor = Math.abs(cred);
      }

      const descricao = celula(linha, colDescricao)
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 255);

      if (!data || !valor || !descricao) {
        puladas++;
        continue;
      }
      lista.push({
        date: data,
        description: descricao,
        amount_cents: inverter ? -valor : valor,
      });
    }
    return { validos: lista, ignoradas: puladas };
  }, [linhas, cabecalho, modo, colData, colDescricao, colValor, colDebito, colCredito, inverter]);

  async function confirmar() {
    if (validos.length > 5000) {
      setErro("O ficheiro tem mais de 5000 movimentos. Divide-o em partes mais pequenas.");
      return;
    }
    setErro("");
    setAImportar(true);
    try {
      setResultado(await importTransactions(validos));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao importar.");
    } finally {
      setAImportar(false);
    }
  }

  function novaImportacao() {
    setLinhas(null);
    setResultado(null);
    setErro("");
  }

  const nomes = linhas?.[cabecalho] ?? [];

  return (
    <main className="cartao largo">
      <header>
        <h1>Importar CSV</h1>
        <Link to="/transacoes">← Voltar</Link>
      </header>

      {erro && <p className="erro">{erro}</p>}

      {resultado ? (
        <section>
          <p>
            ✅ <strong>{resultado.imported}</strong> transações importadas.
            {resultado.skipped > 0 && (
              <> {resultado.skipped} já existiam e foram ignoradas.</>
            )}
          </p>
          <div className="botoes">
            <Link to="/transacoes">Ver transações</Link>
            <button onClick={novaImportacao}>Importar outro ficheiro</button>
          </div>
        </section>
      ) : (
        <>
          <input type="file" accept=".csv,text/csv" onChange={aoEscolherFicheiro} />

          {linhas && (
            <>
              <h2>{nomeFicheiro}</h2>

              <h3>1. Onde começa a tabela?</h3>
              <p>
                Estas são as primeiras linhas do ficheiro. Indica o número da linha que tem os
                nomes das colunas.
              </p>
              <div className="previa">
                <table className="tabela">
                  <tbody>
                    {linhas.slice(0, 6).map((l, i) => (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        {l.map((c, j) => (
                          <td key={j}>{c}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <label>
                Linha do cabeçalho{" "}
                <input
                  type="number"
                  min={1}
                  max={linhas.length}
                  value={cabecalho + 1}
                  onChange={(e) => {
                    const n = Number(e.target.value) - 1;
                    if (n >= 0 && n < linhas.length) escolherCabecalho(linhas, n);
                  }}
                />
              </label>

              <h3>2. Que coluna é cada coisa?</h3>
              <div className="formulario">
                <SeletorColuna rotulo="Data" valor={colData} onChange={setColData} nomes={nomes} />
                <SeletorColuna
                  rotulo="Descrição"
                  valor={colDescricao}
                  onChange={setColDescricao}
                  nomes={nomes}
                />

                <label>
                  Como vem o valor?
                  <select value={modo} onChange={(e) => setModo(e.target.value as "uma" | "duas")}>
                    <option value="uma">Uma coluna só (com sinal)</option>
                    <option value="duas">Duas colunas: débito e crédito</option>
                  </select>
                </label>

                {modo === "uma" ? (
                  <SeletorColuna
                    rotulo="Valor"
                    valor={colValor}
                    onChange={setColValor}
                    nomes={nomes}
                  />
                ) : (
                  <>
                    <SeletorColuna
                      rotulo="Débito (saídas)"
                      valor={colDebito}
                      onChange={setColDebito}
                      nomes={nomes}
                    />
                    <SeletorColuna
                      rotulo="Crédito (entradas)"
                      valor={colCredito}
                      onChange={setColCredito}
                      nomes={nomes}
                    />
                  </>
                )}

                {modo === "uma" && (
                  <label>
                    <input
                      type="checkbox"
                      checked={inverter}
                      onChange={(e) => setInverter(e.target.checked)}
                    />{" "}
                    Inverter o sinal (marca se as despesas aparecem como positivas)
                  </label>
                )}
              </div>

              <h3>3. Pré-visualização</h3>
              <p>
                <strong>{validos.length}</strong> movimentos prontos a importar
                {ignoradas > 0 && (
                  <>
                    {" "}
                    · {ignoradas} linhas ignoradas (sem data, descrição ou valor válidos, como
                    totais ou notas no fim do ficheiro)
                  </>
                )}
              </p>

              {validos.length > 0 && (
                <div className="previa">
                  <table className="tabela">
                    <thead>
                      <tr>
                        <th>Data</th>
                        <th>Descrição</th>
                        <th>Valor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {validos.slice(0, 8).map((v, i) => (
                        <tr key={i}>
                          <td>{v.date.split("-").reverse().join("/")}</td>
                          <td>{v.description}</td>
                          <td className={v.amount_cents < 0 ? "despesa" : "entrada"}>
                            {formatarEuros(v.amount_cents)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <button onClick={confirmar} disabled={validos.length === 0 || aImportar}>
                {aImportar ? "A importar…" : `Importar ${validos.length} movimentos`}
              </button>
            </>
          )}
        </>
      )}
    </main>
  );
}
