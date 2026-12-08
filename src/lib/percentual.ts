/** Lê um percentual digitado: "40", "33,33", "33.33", "12,5%". Retorna null se inválido. */
export function lerPercentual(texto: string): number | null {
  const t = texto.replace("%", "").replace(/\s/g, "").replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(t)) return null;
  return Number(t);
}

export function formatarPercentual(valor: number): string {
  return `${valor.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}%`;
}
