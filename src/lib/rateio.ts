/**
 * Regra do relatório financeiro e do rateio.
 *
 * Regras combinadas:
 * - O relatório cobre um período de meses (mês inicial e final, inclusive).
 * - Entradas = mensalidades (filtradas pelo MÊS DE REFERÊNCIA).
 * - Saídas = despesas gerais (filtradas pelo mês da data da despesa).
 * - Os percentuais do rateio são digitados na hora de gerar o relatório.
 * - Saldo = total de entradas − total de saídas.
 * - O rateio é OPCIONAL e é calculado SOMENTE sobre o total de entradas
 *   (nunca sobre o saldo). Cada profissional selecionado recebe o seu
 *   percentual sobre esse total.
 * - A soma dos percentuais pode ser até 100%. O que sobrar aparece como
 *   "Escola" no relatório.
 *
 * Todos os valores são em centavos (inteiros), para que nenhum centavo se perca.
 * Percentuais aceitam até 2 casas decimais (ex.: 33,33%).
 */

export interface LancamentoValor {
  valorCentavos: number;
}

export interface ParticipanteRateio {
  profissionalId: string;
  nome: string;
  /** Percentual de 0 a 100, com até 2 casas decimais. Ex.: 40 ou 33.33 */
  percentual: number;
}

export interface LinhaRateio extends ParticipanteRateio {
  valorCentavos: number;
}

export interface ResultadoRateio {
  /** Base do rateio: sempre o total de entradas do período. */
  baseCentavos: number;
  linhas: LinhaRateio[];
  percentualTotal: number;
  percentualNaoRateado: number;
  naoRateadoCentavos: number;
}

export interface ResultadoRelatorio {
  totalEntradasCentavos: number;
  totalSaidasCentavos: number;
  saldoCentavos: number;
  /** null quando o relatório é gerado sem rateio. */
  rateio: ResultadoRateio | null;
}

export class RateioErro extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "RateioErro";
  }
}

/** 100% em "pontos-base" (centésimos de ponto percentual). */
const CEM_POR_CENTO_BP = 10_000;

function percentualParaBp(percentual: number, nome: string): number {
  if (!Number.isFinite(percentual)) {
    throw new RateioErro(`Percentual inválido para ${nome}.`);
  }
  const bp = Math.round(percentual * 100);
  if (Math.abs(bp - percentual * 100) > 1e-6) {
    throw new RateioErro(
      `O percentual de ${nome} deve ter no máximo 2 casas decimais.`,
    );
  }
  if (bp <= 0) {
    throw new RateioErro(`O percentual de ${nome} deve ser maior que zero.`);
  }
  if (bp > CEM_POR_CENTO_BP) {
    throw new RateioErro(`O percentual de ${nome} não pode passar de 100%.`);
  }
  return bp;
}

function somar(lancamentos: LancamentoValor[]): number {
  return lancamentos.reduce((total, l) => {
    if (!Number.isInteger(l.valorCentavos) || l.valorCentavos < 0) {
      throw new RateioErro("Todos os valores devem ser centavos inteiros e não negativos.");
    }
    return total + l.valorCentavos;
  }, 0);
}

/**
 * Divide o total de entradas entre os profissionais conforme os percentuais.
 * O arredondamento usa o método do maior resto: os centavos que sobram são
 * dados a quem teve a maior fração, então a soma sempre fecha certinho.
 */
export function calcularRateio(
  totalEntradasCentavos: number,
  participantes: ParticipanteRateio[],
): ResultadoRateio {
  if (participantes.length === 0) {
    throw new RateioErro("Selecione ao menos um profissional para o rateio.");
  }

  const vistos = new Set<string>();
  const bps = participantes.map((p) => {
    if (vistos.has(p.profissionalId)) {
      throw new RateioErro(`${p.nome} foi selecionado(a) mais de uma vez.`);
    }
    vistos.add(p.profissionalId);
    return percentualParaBp(p.percentual, p.nome);
  });

  const somaBp = bps.reduce((a, b) => a + b, 0);
  if (somaBp > CEM_POR_CENTO_BP) {
    throw new RateioErro(
      `A soma dos percentuais é ${(somaBp / 100).toFixed(2).replace(".", ",")}% e não pode passar de 100%.`,
    );
  }

  // Valor total a ratear (arredondado ao centavo mais próximo).
  const totalRateado = Math.round((totalEntradasCentavos * somaBp) / CEM_POR_CENTO_BP);

  // Parte inteira de cada um + resto para desempate.
  const partes = bps.map((bp, indice) => {
    const exato = (totalEntradasCentavos * bp) / CEM_POR_CENTO_BP;
    const inteiro = Math.floor(exato);
    return { indice, inteiro, resto: exato - inteiro };
  });

  let centavosSobrando = totalRateado - partes.reduce((a, p) => a + p.inteiro, 0);
  const porMaiorResto = [...partes].sort(
    (a, b) => b.resto - a.resto || a.indice - b.indice,
  );
  for (const parte of porMaiorResto) {
    if (centavosSobrando <= 0) break;
    parte.inteiro += 1;
    centavosSobrando -= 1;
  }

  const linhas: LinhaRateio[] = participantes.map((p, i) => ({
    ...p,
    percentual: bps[i] / 100,
    valorCentavos: partes[i].inteiro,
  }));

  return {
    baseCentavos: totalEntradasCentavos,
    linhas,
    percentualTotal: somaBp / 100,
    percentualNaoRateado: (CEM_POR_CENTO_BP - somaBp) / 100,
    naoRateadoCentavos: totalEntradasCentavos - totalRateado,
  };
}

/**
 * Monta os números do relatório de um período.
 * Passe `rateio` com a lista de profissionais e percentuais para incluir o
 * rateio; passe `null` (ou omita) para gerar o relatório sem rateio.
 */
export function calcularRelatorio(input: {
  entradas: LancamentoValor[];
  saidas: LancamentoValor[];
  rateio?: ParticipanteRateio[] | null;
}): ResultadoRelatorio {
  const totalEntradasCentavos = somar(input.entradas);
  const totalSaidasCentavos = somar(input.saidas);

  return {
    totalEntradasCentavos,
    totalSaidasCentavos,
    saldoCentavos: totalEntradasCentavos - totalSaidasCentavos,
    rateio:
      input.rateio && input.rateio.length > 0
        ? calcularRateio(totalEntradasCentavos, input.rateio)
        : null,
  };
}

// ---------- Rateio por modalidade (pedido da Cassine, 17/12/2026) ----------
// O percentual de cada professor vale sobre o total das modalidades DELE.
// Tudo o que não vai para os professores fica com a Escola.

export interface ParticipanteModalidade extends ParticipanteRateio {
  /** Modalidades (turmas) do professor. */
  turmaIds: string[];
}

export interface TotalModalidade {
  turmaId: string | null;
  nome: string;
  valorCentavos: number;
}

export interface LinhaRateioModalidade {
  profissionalId: string;
  nome: string;
  percentual: number;
  /** Total das modalidades do professor (base do percentual). */
  baseCentavos: number;
  valorCentavos: number;
  modalidades: { nome: string; valorCentavos: number }[];
}

export interface ResultadoRateioModalidade {
  totalCentavos: number;
  linhas: LinhaRateioModalidade[];
  escolaCentavos: number;
  /** Quanto a parte da Escola representa do total (informativo). */
  escolaPercentual: number;
}

export function calcularRateioPorModalidade(
  totais: TotalModalidade[],
  participantes: ParticipanteModalidade[],
): ResultadoRateioModalidade {
  if (participantes.length === 0) throw new RateioErro("Selecione ao menos um professor para o rateio.");
  const totalCentavos = somar(totais);
  const vistos = new Set<string>();
  const linhas = participantes.map((p) => {
    if (vistos.has(p.profissionalId)) throw new RateioErro(`${p.nome} foi selecionado(a) mais de uma vez.`);
    vistos.add(p.profissionalId);
    const bp = percentualParaBp(p.percentual, p.nome);
    const modalidades = totais
      .filter((t) => t.turmaId !== null && p.turmaIds.includes(t.turmaId))
      .map((t) => ({ nome: t.nome, valorCentavos: t.valorCentavos }));
    const baseCentavos = modalidades.reduce((s, m) => s + m.valorCentavos, 0);
    return {
      profissionalId: p.profissionalId,
      nome: p.nome,
      percentual: bp / 100,
      baseCentavos,
      valorCentavos: Math.round((baseCentavos * bp) / CEM_POR_CENTO_BP),
      modalidades,
    };
  });
  const dosProfessores = linhas.reduce((s, l) => s + l.valorCentavos, 0);
  if (dosProfessores > totalCentavos) {
    throw new RateioErro("A parte dos professores passa do total das entradas (há modalidades com mais de um professor). Ajuste os percentuais.");
  }
  const escolaCentavos = totalCentavos - dosProfessores;
  return {
    totalCentavos,
    linhas,
    escolaCentavos,
    escolaPercentual: totalCentavos ? Math.round((escolaCentavos / totalCentavos) * 10000) / 100 : 0,
  };
}

const MES = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Verifica se uma data (AAAA-MM-DD) ou mês (AAAA-MM) cai no período de meses
 * informado (AAAA-MM a AAAA-MM, inclusive). Para entradas use o mês de
 * referência; para saídas use a data da despesa.
 */
export function dentroDoPeriodo(data: string, mesInicio: string, mesFim: string): boolean {
  if (!MES.test(mesInicio) || !MES.test(mesFim)) {
    throw new RateioErro("Informe o período no formato AAAA-MM.");
  }
  if (mesInicio > mesFim) {
    throw new RateioErro("O mês inicial deve ser anterior ou igual ao mês final.");
  }
  const mes = data.slice(0, 7);
  return mes >= mesInicio && mes <= mesFim;
}

/** Formata centavos como moeda brasileira. Ex.: 123456 => "R$ 1.234,56" */
export function formatarReais(centavos: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
    .format(centavos / 100)
    .replace(/ /g, " ");
}
