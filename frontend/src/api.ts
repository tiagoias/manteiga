export interface User {
  id: number;
  email: string;
  name: string;
}

export interface Transaction {
  id: number;
  date: string; // "AAAA-MM-DD", é como o JSON traz as datas
  description: string;
  amount_cents: number;
  category_id: number | null;
  notes: string | null;
  reviewed: boolean;
}

export interface TransactionInput {
  date: string;
  description: string;
  amount_cents: number;
  category_id: number | null;
  notes: string | null;
}

export type TransactionPatch = Partial<TransactionInput> & { reviewed?: boolean };

export interface Category {
  id: number;
  name: string;
  kind: string;
  icon: string | null;
}

const TOKEN_KEY = "manteiga.token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// Quem quiser ser avisado quando a sessão expira regista aqui uma função.
let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`/api${path}`, { ...options, headers });

  if (!res.ok) {
    if (res.status === 401 && token) {
      setToken(null);
      onUnauthorized();
    }
    let mensagem = "Ocorreu um erro. Tenta novamente.";
    try {
      const corpo = await res.json();
      if (typeof corpo.detail === "string") mensagem = corpo.detail;
      else if (res.status === 422) mensagem = "Dados inválidos. Verifica os campos.";
    } catch {
      // a resposta não tinha JSON; fica a mensagem genérica
    }
    throw new Error(mensagem);
  }
    if (res.status === 204) return undefined as T;
  return res.json();
}

export async function login(email: string, password: string): Promise<void> {
  const dados = await request<{ access_token: string }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setToken(dados.access_token);
}

export async function register(email: string, name: string, password: string): Promise<void> {
  await request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, name, password }),
  });
  await login(email, password); // depois de criar a conta, entra logo
}

export function logout() {
  setToken(null);
}

export const getMe = () => request<User>("/auth/me");
export const getCategories = () => request<Category[]>("/categories");

export interface TransactionFilters {
  q?: string;
  month?: string; // "AAAA-MM"
  category_id?: number;
  reviewed?: boolean;
}

export function getTransactions(filtros: TransactionFilters = {}) {
  const params = new URLSearchParams();
  if (filtros.q) params.set("q", filtros.q);
  if (filtros.month) params.set("month", filtros.month);
  if (filtros.category_id !== undefined) params.set("category_id", String(filtros.category_id));
  if (filtros.reviewed !== undefined) params.set("reviewed", String(filtros.reviewed));
  const texto = params.toString();
  return request<Transaction[]>(`/transactions${texto ? `?${texto}` : ""}`);
}

export const createTransaction = (dados: TransactionInput) =>
  request<Transaction>("/transactions", {
    method: "POST",
    body: JSON.stringify(dados),
  });

export const updateTransaction = (id: number, dados: TransactionPatch) =>
  request<Transaction>(`/transactions/${id}`, {
    method: "PATCH",
    body: JSON.stringify(dados),
  });

export const deleteTransaction = (id: number) =>
  request<void>(`/transactions/${id}`, { method: "DELETE" });

export interface TransactionImportItem {
  date: string;
  description: string;
  amount_cents: number;
}

export interface ImportResult {
  imported: number;
  skipped: number;
}

export const importTransactions = (itens: TransactionImportItem[]) =>
  request<ImportResult>("/transactions/import", {
    method: "POST",
    body: JSON.stringify({ transactions: itens }),
  });

export interface Rule {
  id: number;
  text: string;
  category_id: number;
  priority: number;
}

export interface RuleInput {
  text: string;
  category_id: number;
  priority: number;
}

export const getRules = () => request<Rule[]>("/rules");

export const createRule = (dados: RuleInput) =>
  request<Rule>("/rules", {
    method: "POST",
    body: JSON.stringify(dados),
  });

export const updateRule = (id: number, dados: Partial<RuleInput>) =>
  request<Rule>(`/rules/${id}`, {
    method: "PATCH",
    body: JSON.stringify(dados),
  });

export const deleteRule = (id: number) =>
  request<void>(`/rules/${id}`, { method: "DELETE" });

export const applyRules = () =>
  request<{ categorized: number }>("/transactions/apply-rules", { method: "POST" });