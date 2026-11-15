import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [erro, setErro] = useState("");
  const [aProcessar, setAProcessar] = useState(false);
  const isLogin = mode === "login";

  // Já tens sessão? Não faz sentido estar aqui.
  if (user) return <Navigate to="/" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault(); // impede o browser de recarregar a página
    setErro("");
    setAProcessar(true);
    try {
      if (isLogin) await login(email, password);
      else await register(email, name, password);
      navigate("/", { replace: true });
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Ocorreu um erro.");
    } finally {
      setAProcessar(false);
    }
  }

  return (
    <main className="cartao">
      <h1>{isLogin ? "Entrar" : "Criar conta"}</h1>
      <form onSubmit={onSubmit}>
        {!isLogin && (
          <label>
            Nome
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} />
          </label>
        )}
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Palavra-passe
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={isLogin ? undefined : 8}
            required
          />
        </label>
        {erro && <p className="erro">{erro}</p>}
        <button disabled={aProcessar}>
          {aProcessar ? "A processar…" : isLogin ? "Entrar" : "Criar conta"}
        </button>
      </form>
      <p>
        {isLogin ? (
          <>Ainda não tens conta? <Link to="/registo">Criar conta</Link></>
        ) : (
          <>Já tens conta? <Link to="/entrar">Entrar</Link></>
        )}
      </p>
    </main>
  );
}
