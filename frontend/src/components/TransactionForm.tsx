import { useState, type FormEvent } from "react";
import type { Category, Transaction, TransactionInput } from "../api";
import { centimosParaTexto, eurosParaCentimos } from "../dinheiro";

interface Props {
  categorias: Category[];
  inicial: Transaction | null; // null = nova transação
  onGuardar: (dados: TransactionInput) => Promise<void>;
  onCancelar: () => void;
}

export default function TransactionForm({ categorias, inicial, onGuardar, onCancelar }: Props) {
  // "sv-SE" devolve a data local no formato AAAA-MM-DD
  const hoje = new Date().toLocaleDateString("sv-SE");

  const [data, setData] = useState(inicial?.date ?? hoje);
  const [descricao, setDescricao] = useState(inicial?.description ?? "");
  const [tipo, setTipo] = useState<"despesa" | "entrada">(
    inicial && inicial.amount_cents > 0 ? "entrada" : "despesa"
  );
  const [valor, setValor] = useState(inicial ? centimosParaTexto(inicial.amount_cents) : "");
  const [categoriaId, setCategoriaId] = useState(
    inicial?.category_id ? String(inicial.category_id) : ""
  );
  const [notas, setNotas] = useState(inicial?.notes ?? "");
  const [erro, setErro] = useState("");
  const [aGuardar, setAGuardar] = useState(false);

  async function submeter(e: FormEvent) {
    e.preventDefault();
    setErro("");

    const centimos = eurosParaCentimos(valor);
    if (centimos === null || centimos === 0) {
      setErro("Escreve um valor válido, por exemplo 12,50.");
      return;
    }
    if (!descricao.trim()) {
      setErro("Escreve uma descrição.");
      return;
    }

    setAGuardar(true);
    try {
      await onGuardar({
        date: data,
        description: descricao.trim(),
        amount_cents: tipo === "despesa" ? -centimos : centimos,
        category_id: categoriaId ? Number(categoriaId) : null,
        notes: notas.trim() || null,
      });
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao guardar.");
      setAGuardar(false);
    }
  }

  return (
    <form onSubmit={submeter} className="formulario">
      <h2>{inicial ? "Editar transação" : "Nova transação"}</h2>

      <label>
        Tipo
        <select value={tipo} onChange={(e) => setTipo(e.target.value as "despesa" | "entrada")}>
          <option value="despesa">Despesa</option>
          <option value="entrada">Entrada</option>
        </select>
      </label>

      <label>
        Data
        <input type="date" value={data} onChange={(e) => setData(e.target.value)} required />
      </label>

      <label>
        Descrição
        <input value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={255} />
      </label>

      <label>
        Valor (€)
        <input
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          placeholder="12,50"
          inputMode="decimal"
        />
      </label>

      <label>
        Categoria
        <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
          <option value="">Sem categoria</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
      </label>

      <label>
        Notas (opcional)
        <textarea value={notas} onChange={(e) => setNotas(e.target.value)} rows={2} />
      </label>

      {erro && <p className="erro">{erro}</p>}

      <div className="botoes">
        <button type="submit" disabled={aGuardar}>
          {aGuardar ? "A guardar…" : "Guardar"}
        </button>
        <button type="button" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
