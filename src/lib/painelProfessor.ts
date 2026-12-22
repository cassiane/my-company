/**
 * Contas da página inicial do professor, sem banco de dados.
 * O professor vê o total das modalidades dele e a parte que recebe. O percentual não
 * fica no cadastro: vem dos relatórios com rateio que a escola já enviou a ele.
 */

export interface PercentualEnviado {
  /** Primeiro mês do relatório, "AAAA-MM". */
  mes: string;
  /** Período como aparece no relatório (ex.: "nov/2026"). */
  periodo: string;
  percentual: number;
}

/** Percentual do professor num relatório enviado (cópia em JSON), ou null se foi sem rateio. */
export function percentualDoRelatorio(dados: unknown, profissionalId: string): number | null {
  const linhas = (dados as { rateio?: { linhas?: unknown } | null } | null)?.rateio?.linhas;
  if (!Array.isArray(linhas)) return null;
  const linha = linhas.find((l) => l?.profissionalId === profissionalId);
  const p = linha?.percentual;
  return typeof p === "number" && p > 0 && p <= 100 ? p : null;
}

/**
 * Percentual que vale para um mês: o do relatório mais recente até esse mês; se só
 * houver relatórios de meses seguintes, o mais próximo.
 * @param enviados do mais recente para o mais antigo
 */
export function percentualDoMes(enviados: PercentualEnviado[], mes: string): PercentualEnviado | null {
  return enviados.find((e) => e.mes <= mes) ?? enviados[enviados.length - 1] ?? null;
}

/** Parte do professor em centavos (mesmo arredondamento do relatório), ou null sem percentual. */
export function parteDoProfessor(totalCentavos: number, percentual: number | null | undefined): number | null {
  if (percentual == null) return null;
  return Math.round((totalCentavos * Math.round(percentual * 100)) / 10_000);
}

/** Soma meses a "AAAA-MM". */
export function somarMeses(mes: string, quantos: number): string {
  const [a, m] = mes.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1 + quantos, 1)).toISOString().slice(0, 7);
}

/** Previsão: soma das mensalidades das matrículas ativas. Conta à parte as sem valor cadastrado. */
export function preverMensalidades(mensalidades: (number | null)[]) {
  return {
    totalCentavos: mensalidades.reduce<number>((s, v) => s + (v ?? 0), 0),
    matriculas: mensalidades.length,
    semValor: mensalidades.filter((v) => v === null).length,
  };
}
