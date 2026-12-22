/**
 * Valor da mensalidade (sem banco de dados). A modalidade tem um valor só ou valores
 * conforme quantas aulas por semana o aluno faz, contadas pelos horários da matrícula.
 * Decisão da Cassine (22/12/2026): contam juntas as aulas das modalidades da mesma
 * categoria, e o valor é dividido entre elas. Ex.: Kangoo 2x custa R$ 220; uma aula com
 * cada professora = R$ 110 em cada modalidade.
 * Com 3 aulas por semana ou mais, em modalidades diferentes, há 10% de desconto sobre a soma,
 * repartido entre as mensalidades antes do rateio.
 */
import { horariosVigentes } from "./horariosModalidade";
import { formatarReais } from "./rateio";

export const DESCONTO_PERCENTUAL = 10;
export const AULAS_PARA_DESCONTO = 3;

export interface Precos {
  /** Valor único ou, se houver os de baixo, o de 1x na semana. */
  mensalidadeCentavos: number | null;
  mensalidade2xCentavos: number | null;
  /** 3x ou mais. */
  mensalidade3xCentavos: number | null;
}

/** Campos de preço para as consultas de Turma. */
export const camposPreco = { mensalidadeCentavos: true, mensalidade2xCentavos: true, mensalidade3xCentavos: true } as const;

/** Campos de Matricula usados para calcular o valor dela. */
export const matriculaComPreco = {
  turmaId: true,
  horarios: { select: { horarioId: true } },
  turma: { select: { categoria: true, ...camposPreco, horarios: { select: { id: true, dataFim: true } } } },
} as const;

export function cobraPorVezes(t: Precos): boolean {
  return t.mensalidade2xCentavos !== null || t.mensalidade3xCentavos !== null;
}

/**
 * Aulas por semana do aluno na modalidade, ou null se não dá para saber: a matrícula não tem
 * horários marcados e a modalidade tem mais de um.
 */
export function vezesPorSemana(horarios: { id: string; dataFim: Date | null }[], escolhidos: { horarioId: string }[], hoje: string): number | null {
  const vigentes = horariosVigentes(horarios, hoje);
  if (vigentes.length === 1) return 1;
  return vigentes.filter((h) => escolhidos.some((e) => e.horarioId === h.id)).length || null;
}

export interface ItemMensalidade extends Precos {
  turmaId: string;
  categoria: string | null;
  /** Aulas por semana nesta modalidade (null = horários não marcados). */
  vezes: number | null;
}

export function itemMensalidade(
  m: { turmaId: string; horarios: { horarioId: string }[]; turma: Precos & { categoria: string | null; horarios: { id: string; dataFim: Date | null }[] } },
  hoje: string,
): ItemMensalidade {
  const { categoria, mensalidadeCentavos, mensalidade2xCentavos, mensalidade3xCentavos } = m.turma;
  return { turmaId: m.turmaId, categoria, mensalidadeCentavos, mensalidade2xCentavos, mensalidade3xCentavos, vezes: vezesPorSemana(m.turma.horarios, m.horarios, hoje) };
}

export interface Mensalidade {
  /** Valor nesta modalidade, ou null se falta marcar os horários ou cadastrar o valor. */
  valorCentavos: number | null;
  /** Aulas por semana na categoria inteira. null = o valor não depende disso ou faltam horários. */
  vezes: number | null;
  /** Valor cheio, antes de dividir entre as modalidades da categoria. */
  cheioCentavos: number | null;
  /** Aulas por semana que deram o desconto (null = sem desconto). */
  aulasDesconto: number | null;
  /** Quanto o desconto tirou de `valorCentavos`. */
  descontoCentavos: number;
}

const precoDe = (p: Precos, vezes: number) => (vezes === 1 ? p.mensalidadeCentavos : vezes === 2 ? p.mensalidade2xCentavos : p.mensalidade3xCentavos);

type SemDesconto = Omit<Mensalidade, "aulasDesconto" | "descontoCentavos">;

/** Modalidades da mesma categoria formam um grupo; sem categoria, cada uma é o seu. */
const grupoDe = (i: ItemMensalidade) => (i.categoria === null ? `turma|${i.turmaId}` : `categoria|${i.categoria}`);

function semDesconto(item: ItemMensalidade, todas: ItemMensalidade[]): SemDesconto {
  if (!cobraPorVezes(item)) return { valorCentavos: item.mensalidadeCentavos, vezes: null, cheioCentavos: item.mensalidadeCentavos };
  const juntas = todas.filter((o) => grupoDe(o) === grupoDe(item) && cobraPorVezes(o));
  if (juntas.some((o) => o.vezes === null)) return { valorCentavos: null, vezes: null, cheioCentavos: null };
  const vezes = juntas.reduce((s, o) => s + o.vezes!, 0);
  const cheio = precoDe(item, vezes);
  if (cheio === null) return { valorCentavos: null, vezes, cheioCentavos: null };
  // Diferença entre acumulados: as partes sempre somam o valor cheio, sem sobrar centavo.
  const antes = juntas.slice(0, juntas.indexOf(item)).reduce((s, o) => s + o.vezes!, 0);
  const ate = (v: number) => Math.round((cheio * v) / vezes);
  return { valorCentavos: ate(antes + item.vezes!) - ate(antes), vezes, cheioCentavos: cheio };
}

/**
 * Aulas por semana que contam para o desconto, ou null se não chega lá. Modalidade sem
 * horários marcados conta uma. Só vale com mensalidades de grupos diferentes: quem faz uma
 * só já paga o valor dela.
 */
function aulasComDesconto(todas: ItemMensalidade[]): number | null {
  const aulas = todas.reduce((s, o) => s + (o.vezes ?? 1), 0);
  return aulas >= AULAS_PARA_DESCONTO && new Set(todas.map(grupoDe)).size > 1 ? aulas : null;
}

/**
 * Mensalidade do aluno em `item`, sabendo as outras modalidades que ele faz (`outras` pode
 * incluir o próprio item).
 */
export function mensalidadeDoAluno(item: ItemMensalidade, outras: ItemMensalidade[]): Mensalidade {
  const todas = [item, ...outras.filter((o) => o.turmaId !== item.turmaId)].sort((a, b) => a.turmaId.localeCompare(b.turmaId));
  const base = semDesconto(item, todas);
  const aulasDesconto = aulasComDesconto(todas);
  if (aulasDesconto === null || base.valorCentavos === null) return { ...base, aulasDesconto: null, descontoCentavos: 0 };
  // O desconto é da soma; também por acumulados, para as partes fecharem com ele.
  const antes = todas.slice(0, todas.indexOf(item)).reduce((s, o) => s + (semDesconto(o, todas).valorCentavos ?? 0), 0);
  const ate = (v: number) => Math.round((v * DESCONTO_PERCENTUAL) / 100);
  const descontoCentavos = ate(antes + base.valorCentavos) - ate(antes);
  return { ...base, valorCentavos: base.valorCentavos - descontoCentavos, aulasDesconto, descontoCentavos };
}

/** Linhas para mostrar os preços: "R$ 110,00 por mês" ou uma por quantidade de aulas. */
export function resumoPrecos(t: Precos & { categoria: string | null }): string[] {
  if (!cobraPorVezes(t)) return t.mensalidadeCentavos === null ? [] : [`${formatarReais(t.mensalidadeCentavos)} por mês`];
  const onde = t.categoria ? ` em ${t.categoria}` : "";
  return (
    [
      [t.mensalidadeCentavos, "1x na semana"],
      [t.mensalidade2xCentavos, "2x na semana"],
      [t.mensalidade3xCentavos, "3x ou mais na semana"],
    ] as const
  ).flatMap(([valor, vezes]) => (valor === null ? [] : [`${vezes}${onde}: ${formatarReais(valor)} por mês`]));
}
