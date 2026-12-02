import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  createRule,
  applyRules,
  deleteRule,
  getCategories,
  getRules,
  updateRule,
  type Category,
  type Rule,
} from "../api";

export default function Rules() {
  const [regras, setRegras] = useState<Rule[]>([]);
  const [categorias, setCategorias] = useState<Category[]>([]);
  const [aEditar, setAEditar] = useState<Rule | null>(null);
  const [texto, setTexto] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [categoriaId, setCategoriaId] = useState("");
  const [prioridade, setPrioridade] = useState("0");
  const [erro, setErro] = useState("");

  async function carregar() {
    try {
      setRegras(await getRules());
      setErro("");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao carregar.");
    }
  }

  useEffect(() => {
    getCategories().then(setCategorias).catch(() => setCategorias([]));
    carregar();
  }, []);

  function limparForm() {
    setAEditar(null);
    setTexto("");
    setCategoriaId("");
    setPrioridade("0");
  }

  function abrirEdicao(r: Rule) {
    setAEditar(r);
    setTexto(r.text);
    setCategoriaId(String(r.category_id));
    setPrioridade(String(r.priority));
    setErro("");
  }

  async function submeter(e: FormEvent) {
    e.preventDefault();
    setErro("");

    if (!texto.trim()) {
      setErro("Escreve o texto a procurar.");
      return;
    }
    if (!categoriaId) {
      setErro("Escolhe uma categoria.");
      return;
    }
    const prio = Number(prioridade);
    if (!Number.isInteger(prio)) {
      setErro("A prioridade tem de ser um número inteiro.");
      return;
    }

    const dados = { text: texto.trim(), category_id: Number(categoriaId), priority: prio };
    try {
      if (aEditar) await updateRule(aEditar.id, dados);
      else await createRule(dados);
      limparForm();
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao guardar.");
    }
  }

  async function apagar(r: Rule) {
    if (!window.confirm(`Apagar a regra "${r.text}"?`)) return;
    try {
      await deleteRule(r.id);
      if (aEditar?.id === r.id) limparForm();
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao apagar.");
    }
  }

async function aplicar() {
  setErro("");
  setMensagem("");
  try {
    const r = await applyRules();
    setMensagem(
      r.categorized === 0
        ? "Nenhuma transação sem categoria coincide com as regras."
        : `${r.categorized} ${r.categorized === 1 ? "transação categorizada" : "transações categorizadas"}.`
    );
  } catch (e) {
    setErro(e instanceof Error ? e.message : "Erro ao aplicar as regras.");
  }
}

  function nomeCategoria(id: number): string {
    const c = categorias.find((x) => x.id === id);
    return c ? `${c.icon ?? ""} ${c.name}` : "—";
  }

  return (
    <main className="cartao largo">
      <header>
        <h1>Regras</h1>
        <Link to="/transacoes">← Transações</Link>
      </header>

      <p>
        Se a descrição de uma transação contiver o texto da regra, recebe a categoria
        dessa regra. Se duas regras coincidirem, ganha a de prioridade mais alta.
      </p>

      <form onSubmit={submeter} className="formulario">
        <h2>{aEditar ? "Editar regra" : "Nova regra"}</h2>

        <label>
          Texto a procurar
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="continente"
            maxLength={100}
          />
        </label>

        <label>
          Categoria
          <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
            <option value="">Escolhe…</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Prioridade
          <input
            type="number"
            value={prioridade}
            onChange={(e) => setPrioridade(e.target.value)}
          />
        </label>

        {erro && <p className="erro">{erro}</p>}

        <div className="botoes">
          <button type="submit">{aEditar ? "Guardar" : "Adicionar"}</button>
          {aEditar && (
            <button type="button" onClick={limparForm}>
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="botoes">
        <button onClick={aplicar}>Aplicar às transações sem categoria</button>
      </div>
      {mensagem && <p>{mensagem}</p>}

      {regras.length === 0 ? (
        <p>Ainda não tens regras.</p>
      ) : (
        <table className="tabela">
          <thead>
            <tr>
              <th>Texto</th>
              <th>Categoria</th>
              <th>Prioridade</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {regras.map((r) => (
              <tr key={r.id}>
                <td>{r.text}</td>
                <td>{nomeCategoria(r.category_id)}</td>
                <td>{r.priority}</td>
                <td>
                  <button onClick={() => abrirEdicao(r)}>Editar</button>
                  <button onClick={() => apagar(r)}>Apagar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}