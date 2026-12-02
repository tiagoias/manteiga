import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  createTransaction,
  deleteTransaction,
  getCategories,
  getTransactions,
  updateTransaction,
  type Category,
  type Transaction,
  type TransactionFilters,
  type TransactionInput,
} from "../api";
import TransactionForm from "../components/TransactionForm";
import { formatarEuros } from "../dinheiro";

type Estado = "todas" | "por-rever" | "revistas";

export default function Transactions() {
  const [transacoes, setTransacoes] = useState<Transaction[]>([]);
  const [categorias, setCategorias] = useState<Category[]>([]);
  const [formAberto, setFormAberto] = useState(false);
  const [aEditar, setAEditar] = useState<Transaction | null>(null);
  const [erro, setErro] = useState("");

  // filtros
  const [pesquisa, setPesquisa] = useState("");
  const [mes, setMes] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("");
  const [estado, setEstado] = useState<Estado>("todas");

  const temFiltros =
    pesquisa !== "" || mes !== "" || categoriaFiltro !== "" || estado !== "todas";

  async function carregar() {
    try {
      const filtros: TransactionFilters = {};
      if (pesquisa.trim()) filtros.q = pesquisa.trim();
      if (mes) filtros.month = mes;
      if (categoriaFiltro) filtros.category_id = Number(categoriaFiltro);
      if (estado === "por-rever") filtros.reviewed = false;
      if (estado === "revistas") filtros.reviewed = true;

      setTransacoes(await getTransactions(filtros));
      setErro("");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao carregar.");
    }
  }

  // as categorias só precisam de ser carregadas uma vez
  useEffect(() => {
    getCategories().then(setCategorias).catch(() => setCategorias([]));
  }, []);

  // as transações recarregam quando um filtro muda (com 300 ms de espera)
  useEffect(() => {
    const espera = setTimeout(carregar, 300);
    return () => clearTimeout(espera);
  }, [pesquisa, mes, categoriaFiltro, estado]);

  function limparFiltros() {
    setPesquisa("");
    setMes("");
    setCategoriaFiltro("");
    setEstado("todas");
  }

  function nomeCategoria(id: number | null): string {
    const c = categorias.find((x) => x.id === id);
    return c ? `${c.icon ?? ""} ${c.name}` : "—";
  }

  function abrirNova() {
    setAEditar(null);
    setFormAberto(true);
  }

  function abrirEdicao(t: Transaction) {
    setAEditar(t);
    setFormAberto(true);
  }

  function fecharForm() {
    setFormAberto(false);
    setAEditar(null);
  }

  async function guardar(dados: TransactionInput) {
    if (aEditar) await updateTransaction(aEditar.id, dados);
    else await createTransaction(dados);
    fecharForm();
    await carregar();
  }

  async function apagar(t: Transaction) {
    if (!window.confirm(`Apagar "${t.description}"?`)) return;
    try {
      await deleteTransaction(t.id);
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao apagar.");
    }
  }

  async function alternarRevista(t: Transaction) {
    try {
      await updateTransaction(t.id, { reviewed: !t.reviewed });
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao atualizar.");
    }
  }

  // totais do que está a ser mostrado
  const entradas = transacoes
    .filter((t) => t.amount_cents > 0)
    .reduce((soma, t) => soma + t.amount_cents, 0);
  const despesas = transacoes
    .filter((t) => t.amount_cents < 0)
    .reduce((soma, t) => soma + t.amount_cents, 0);

  return (
    <main className="cartao largo">
      <header>
        <h1>Transações</h1>
        <Link to="/">← Voltar</Link>
        <Link to="/regras">Regras</Link>
        <Link to="/importar">Importar CSV</Link>
      </header>

      {erro && <p className="erro">{erro}</p>}

      {formAberto ? (
        <TransactionForm
          key={aEditar?.id ?? "nova"}
          categorias={categorias}
          inicial={aEditar}
          onGuardar={guardar}
          onCancelar={fecharForm}
        />
      ) : (
        <button onClick={abrirNova}>+ Nova transação</button>
      )}

      <div className="filtros">
        <input
          type="search"
          placeholder="Pesquisar descrição ou notas…"
          value={pesquisa}
          onChange={(e) => setPesquisa(e.target.value)}
        />
        <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
        <select value={categoriaFiltro} onChange={(e) => setCategoriaFiltro(e.target.value)}>
          <option value="">Todas as categorias</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
        <select value={estado} onChange={(e) => setEstado(e.target.value as Estado)}>
          <option value="todas">Todas</option>
          <option value="por-rever">Por rever</option>
          <option value="revistas">Revistas</option>
        </select>
        {temFiltros && <button onClick={limparFiltros}>Limpar filtros</button>}
      </div>

      {transacoes.length === 0 ? (
        <p>
          {temFiltros
            ? "Nenhuma transação com estes filtros."
            : "Ainda não tens transações."}
        </p>
      ) : (
        <>
          <p className="totais">
            {transacoes.length} transações · Entradas{" "}
            <span className="entrada">{formatarEuros(entradas)}</span> · Despesas{" "}
            <span className="despesa">{formatarEuros(despesas)}</span> · Saldo{" "}
            <strong>{formatarEuros(entradas + despesas)}</strong>
          </p>
          <table className="tabela">
            <thead>
              <tr>
                <th>Data</th>
                <th>Descrição</th>
                <th>Categoria</th>
                <th>Valor</th>
                <th>Revista</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {transacoes.map((t) => (
                <tr key={t.id}>
                  <td>{t.date.split("-").reverse().join("/")}</td>
                  <td>{t.description}</td>
                  <td>{nomeCategoria(t.category_id)}</td>
                  <td className={t.amount_cents < 0 ? "despesa" : "entrada"}>
                    {formatarEuros(t.amount_cents)}
                  </td>
                  <td>
                    <input
                      type="checkbox"
                      checked={t.reviewed}
                      onChange={() => alternarRevista(t)}
                    />
                  </td>
                  <td>
                    <button onClick={() => abrirEdicao(t)}>Editar</button>
                    <button onClick={() => apagar(t)}>Apagar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </main>
  );
}