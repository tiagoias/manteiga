// "12,50" ou "12.5" -> 1250. Devolve null se não for um valor válido.
export function eurosParaCentimos(texto: string): number | null {
  const limpo = texto.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return null;
  return Math.round(parseFloat(limpo) * 100);
}

// -1250 -> "-12,50 €" (para mostrar na tabela)
export function formatarEuros(centimos: number): string {
  return (centimos / 100).toLocaleString("pt-PT", {
    style: "currency",
    currency: "EUR",
  });
}

// -1250 -> "12,50" (para preencher o campo do formulário ao editar)
export function centimosParaTexto(centimos: number): string {
  return (Math.abs(centimos) / 100).toFixed(2).replace(".", ",");
}
