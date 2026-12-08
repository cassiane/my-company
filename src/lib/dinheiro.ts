/**
 * Converte um valor digitado em reais para centavos.
 * Aceita "150", "150,5", "150,50", "1.234,56", "R$ 1.234,56" e "1234.56".
 * Retorna null se não for um valor válido.
 */
export function reaisParaCentavos(texto: string): number | null {
  let t = texto.replace(/R\$/i, "").replace(/\s/g, "");
  if (!t) return null;
  if (t.includes(",")) {
    t = t.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) {
    t = t.replace(/\./g, ""); // "1.234" = mil duzentos e trinta e quatro
  }
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const [inteiro, decimal = ""] = t.split(".");
  return Number(inteiro) * 100 + Number(decimal.padEnd(2, "0"));
}

/** Centavos para o formato do campo de digitação. Ex.: 123456 => "1234,56" */
export function centavosParaCampo(centavos: number | null | undefined): string {
  if (centavos == null) return "";
  return (centavos / 100).toFixed(2).replace(".", ",");
}
