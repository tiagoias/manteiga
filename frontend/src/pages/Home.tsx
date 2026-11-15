import { useEffect, useState } from "react";
import { getCategories, type Category } from "../api";
import { useAuth } from "../auth";
import { Link } from "react-router-dom";

export default function Home() {
  const { user, logout } = useAuth();
  const [categorias, setCategorias] = useState<Category[]>([]);

  useEffect(() => {
    getCategories().then(setCategorias).catch(() => setCategorias([]));
  }, []);

  return (
    <main className="cartao largo">
      <header>
        <h1>Olá, {user?.name}</h1>
	<p><Link to="/transacoes">Ver transações →</Link></p>
        <button onClick={logout}>Sair</button>
      </header>
      <p>Sessão iniciada. Estas categorias vêm da tua API:</p>
      <ul className="etiquetas">
        {categorias.map((c) => (
          <li key={c.id}>{c.icon} {c.name}</li>
        ))}
      </ul>
    </main>
  );
}
