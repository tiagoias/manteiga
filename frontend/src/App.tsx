import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import AuthForm from "./pages/AuthForm";
import Home from "./pages/Home";
import Transactions from "./pages/Transactions";
import ImportCsv from "./pages/ImportCsv";
import Rules from "./pages/Rules";

function RotaPrivada({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p>A carregar…</p>;
  return user ? <>{children}</> : <Navigate to="/entrar" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/entrar" element={<AuthForm mode="login" />} />
      <Route path="/registo" element={<AuthForm mode="register" />} />
      <Route path="/" element={<RotaPrivada><Home /></RotaPrivada>} />
      <Route path="*" element={<Navigate to="/" replace />} />
      <Route path="/transacoes" element={<RotaPrivada><Transactions /></RotaPrivada>} />
      <Route path="/importar" element={<RotaPrivada><ImportCsv /></RotaPrivada>} />
      <Route path="/regras" element={<RotaPrivada><Rules /></RotaPrivada>} />
    </Routes>
  );
}
