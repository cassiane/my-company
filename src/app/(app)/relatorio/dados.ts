import { db } from "@/lib/db";
import { formatarMes, inicioDoMesSeguinte, mesAtual, mesParaData } from "@/lib/datas";
import { lerPercentual } from "@/lib/percentual";
import {
  RateioErro,
  calcularRelatorio,
  type ParticipanteRateio,
  type ResultadoRelatorio,
} from "@/lib/rateio";

export type Busca = Record<string, string | string[] | undefined>;

function um(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

function varios(v: string | string[] | undefined): string[] {
  return Array.isArray(v) ? v : v ? [v] : [];
}

export interface FiltroRelatorio {
  de: string;
  ate: string;
  comRateio: boolean;
  selecionados: string[];
  percentuais: Record<string, string>;
  /** Turmas marcadas ("sem" = entradas sem turma). Vazio = todas. */
  turmas: string[];
  /** true quando o formulário foi enviado com a lista de turmas. */
  filtrouTurmas: boolean;
}

export const SEM_TURMA = "sem";

export function lerFiltro(busca: Busca): FiltroRelatorio {
  const atual = mesAtual();
  const de = mesParaData(um(busca.de)) ? um(busca.de) : atual;
  const ate = mesParaData(um(busca.ate)) ? um(busca.ate) : de;
  const percentuais: Record<string, string> = {};
  for (const [chave, valor] of Object.entries(busca)) {
    if (chave.startsWith("pct_")) percentuais[chave.slice(4)] = um(valor);
  }
  return { de, ate, comRateio: um(busca.rateio) === "1", selecionados: varios(busca.p), percentuais, turmas: varios(busca.t), filtrouTurmas: um(busca.tf) === "1" };
}

export interface LinhaEntrada {
  aluno: string;
  turma: string;
  competencia: string;
  valorCentavos: number;
}
export interface LinhaSaida {
  data: string;
  descricao: string;
  categoria: string;
  valorCentavos: number;
}

export interface LinhaTurma {
  turma: string;
  quantidade: number;
  valorCentavos: number;
}

export interface DadosRelatorio {
  periodo: string;
  /** Nomes das turmas escolhidas, ou null quando são todas. */
  turmasEscolhidas: string[] | null;
  porTurma: LinhaTurma[];
  resultado: ResultadoRelatorio;
  entradas: LinhaEntrada[];
  saidas: LinhaSaida[];
  saidasPorCategoria: { categoria: string; valorCentavos: number }[];
}

export async function montarRelatorio(
  filtro: FiltroRelatorio,
  profissionais: { id: string; nome: string }[],
  turmas: { id: string; nome: string }[],
): Promise<{ dados?: DadosRelatorio; erro?: string }> {
  if (filtro.de > filtro.ate) return { erro: "O mês inicial deve ser anterior ou igual ao mês final." };

  let participantes: ParticipanteRateio[] | null = null;
  if (filtro.comRateio) {
    participantes = [];
    for (const id of filtro.selecionados) {
      const prof = profissionais.find((p) => p.id === id);
      if (!prof) continue;
      const percentual = lerPercentual(filtro.percentuais[id] ?? "");
      if (percentual === null) return { erro: `Informe um percentual válido para ${prof.nome} (ex.: 30 ou 33,33).` };
      participantes.push({ profissionalId: id, nome: prof.nome, percentual });
    }
    if (participantes.length === 0) return { erro: "Para mostrar o rateio, marque ao menos um profissional e informe o percentual." };
  }

  // Turmas: sem filtro (ou com todas marcadas) entram todas as entradas.
  const opcoes = [...turmas.map((t) => t.id), SEM_TURMA];
  const marcadas = filtro.turmas.filter((t) => opcoes.includes(t));
  if (filtro.filtrouTurmas && marcadas.length === 0) return { erro: "Marque ao menos uma modalidade." };
  const todas = !filtro.filtrouTurmas || opcoes.every((o) => marcadas.includes(o));
  const idsTurma = marcadas.filter((t) => t !== SEM_TURMA);
  const filtroTurma = todas
    ? {}
    : {
        OR: [
          ...(idsTurma.length ? [{ turmaId: { in: idsTurma } }] : []),
          ...(marcadas.includes(SEM_TURMA) ? [{ turmaId: null }] : []),
        ],
      };

  const inicio = mesParaData(filtro.de)!;
  const fimMes = mesParaData(filtro.ate)!;
  const [entradas, saidas] = await Promise.all([
    db.entrada.findMany({
      where: { competencia: { gte: inicio, lte: fimMes }, ...filtroTurma },
      orderBy: [{ competencia: "asc" }, { aluno: { nome: "asc" } }],
      include: { aluno: { select: { nome: true } }, turma: { select: { nome: true } } },
    }),
    db.saida.findMany({
      where: { data: { gte: inicio, lt: inicioDoMesSeguinte(fimMes) } },
      orderBy: [{ data: "asc" }, { descricao: "asc" }],
    }),
  ]);

  let resultado: ResultadoRelatorio;
  try {
    resultado = calcularRelatorio({ entradas, saidas, rateio: participantes });
  } catch (e) {
    if (e instanceof RateioErro) return { erro: e.message };
    throw e;
  }

  const porCategoria = new Map<string, number>();
  for (const s of saidas) {
    const c = s.categoria ?? "Sem categoria";
    porCategoria.set(c, (porCategoria.get(c) ?? 0) + s.valorCentavos);
  }

  const porTurma = new Map<string, LinhaTurma>();
  for (const e of entradas) {
    const nome = e.turma?.nome ?? "Sem modalidade";
    const linha = porTurma.get(nome) ?? { turma: nome, quantidade: 0, valorCentavos: 0 };
    linha.quantidade += 1;
    linha.valorCentavos += e.valorCentavos;
    porTurma.set(nome, linha);
  }

  const periodo =
    filtro.de === filtro.ate ? formatarMes(inicio) : `${formatarMes(inicio)} a ${formatarMes(fimMes)}`;

  return {
    dados: {
      periodo,
      turmasEscolhidas: todas
        ? null
        : marcadas.map((t) => (t === SEM_TURMA ? "Sem modalidade" : turmas.find((x) => x.id === t)!.nome)),
      porTurma: [...porTurma.values()].sort((a, b) =>
        a.turma === "Sem modalidade" ? 1 : b.turma === "Sem modalidade" ? -1 : a.turma.localeCompare(b.turma, "pt-BR"),
      ),
      resultado,
      entradas: entradas.map((e) => ({
        aluno: e.aluno.nome,
        turma: e.turma?.nome ?? "",
        competencia: formatarMes(e.competencia),
        valorCentavos: e.valorCentavos,
      })),
      saidas: saidas.map((s) => ({
        data: s.data.toISOString().slice(0, 10).split("-").reverse().join("/"),
        descricao: s.descricao,
        categoria: s.categoria ?? "",
        valorCentavos: s.valorCentavos,
      })),
      saidasPorCategoria: [...porCategoria.entries()]
        .map(([categoria, valorCentavos]) => ({ categoria, valorCentavos }))
        .sort((a, b) => b.valorCentavos - a.valorCentavos),
    },
  };
}
