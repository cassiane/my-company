import { db } from "@/lib/db";
import { formatarMes, inicioDoMesSeguinte, mesAtual, mesParaData } from "@/lib/datas";
import { lerPercentual } from "@/lib/percentual";
import {
  RateioErro,
  calcularRateioPorModalidade,
  calcularRelatorio,
  type ParticipanteModalidade,
  type ResultadoRateioModalidade,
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
  /** Professor do relatório ("" = geral, todas as modalidades). */
  prof: string;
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
  return { de, ate, comRateio: busca.de ? um(busca.rateio) === "1" : true, selecionados: varios(busca.p), percentuais, turmas: varios(busca.t), filtrouTurmas: um(busca.tf) === "1", prof: um(busca.prof) };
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
  /** Nome do professor quando o relatório é de um professor (sem saídas). */
  professor: string | null;
  /** Rateio por modalidade (null = sem rateio). */
  rateio: ResultadoRateioModalidade | null;
  /** Saldo da Escola = parte da Escola (todas as entradas, se não houver rateio) − saídas. */
  saldoEscolaCentavos: number;
  /** Nomes das turmas escolhidas, ou null quando são todas. */
  turmasEscolhidas: string[] | null;
  porTurma: LinhaTurma[];
  resultado: ResultadoRelatorio;
  entradas: LinhaEntrada[];
  saidas: LinhaSaida[];
  saidasPorCategoria: { categoria: string; valorCentavos: number }[];
}

/** Profissionais e modalidades usados no relatório (com os professores de cada modalidade). */
export async function carregarBase(selecionados: string[]) {
  const profissionais = await db.profissional.findMany({
    where: { OR: [{ ativo: true }, { id: { in: selecionados } }] },
    orderBy: { nome: "asc" },
    select: { id: true, nome: true, funcao: true },
  });
  const turmasDb = await db.turma.findMany({
    orderBy: [{ ativa: "desc" }, { nome: "asc" }],
    select: { id: true, nome: true, ativa: true, profissionalId: true, horarios: { select: { instrutores: { select: { id: true } } } } },
  });
  // Professores de cada modalidade: o responsável e os instrutores das aulas.
  const turmas = turmasDb.map((t) => ({
    id: t.id,
    nome: t.nome,
    ativa: t.ativa,
    profissionalIds: [...new Set([...(t.profissionalId ? [t.profissionalId] : []), ...t.horarios.flatMap((h) => h.instrutores.map((i) => i.id))])],
  }));
  return { profissionais, turmas };
}

/** Converte a consulta da URL (?de=...&p=...) no formato de busca do relatório. */
export function consultaParaBusca(consulta: string): Busca {
  const busca: Busca = {};
  for (const [k, v] of new URLSearchParams(consulta)) {
    const atual = busca[k];
    busca[k] = atual === undefined ? v : Array.isArray(atual) ? [...atual, v] : [atual, v];
  }
  return busca;
}

export async function montarRelatorio(
  filtro: FiltroRelatorio,
  profissionais: { id: string; nome: string }[],
  turmasTodas: { id: string; nome: string; profissionalIds: string[] }[],
): Promise<{ dados?: DadosRelatorio; erro?: string }> {
  if (filtro.de > filtro.ate) return { erro: "O mês inicial deve ser anterior ou igual ao mês final." };
  const professor = filtro.prof ? profissionais.find((p) => p.id === filtro.prof) ?? null : null;
  if (filtro.prof && !professor) return { erro: "Professor não encontrado." };
  // No relatório de um professor entram só as modalidades dele.
  const turmas = professor ? turmasTodas.filter((t) => t.profissionalIds.includes(professor.id)) : turmasTodas;
  if (professor && turmas.length === 0) return { erro: `${professor.nome} não tem modalidades (como responsável ou instrutor).` };

  // Rateio: o percentual de cada professor vale sobre o total das modalidades dele;
  // o restante fica com a Escola.
  let participantes: ParticipanteModalidade[] | null = null;
  if (filtro.comRateio) {
    participantes = [];
    for (const id of filtro.selecionados) {
      const prof = profissionais.find((p) => p.id === id);
      if (!prof || (professor && id !== professor.id)) continue;
      const percentual = lerPercentual(filtro.percentuais[id] ?? "");
      if (percentual === null) return { erro: `Informe um percentual válido para ${prof.nome} (ex.: 30 ou 33,33).` };
      const turmaIds = turmasTodas.filter((t) => t.profissionalIds.includes(id)).map((t) => t.id);
      participantes.push({ profissionalId: id, nome: prof.nome, percentual, turmaIds });
    }
    if (participantes.length === 0) return { erro: "Para mostrar o rateio, marque ao menos um professor e informe o percentual." };
  }

  // Turmas: sem filtro (ou com todas marcadas) entram todas as entradas.
  const opcoes = [...turmas.map((t) => t.id), ...(professor ? [] : [SEM_TURMA])];
  const marcadasForm = filtro.turmas.filter((t) => opcoes.includes(t));
  if (filtro.filtrouTurmas && marcadasForm.length === 0) return { erro: "Marque ao menos uma modalidade." };
  const marcadas = filtro.filtrouTurmas ? marcadasForm : opcoes;
  const todas = !professor && opcoes.every((o) => marcadas.includes(o));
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
    // Saídas são despesas gerais da escola: só entram no relatório geral.
    professor
      ? Promise.resolve([])
      : db.saida.findMany({
          where: { data: { gte: inicio, lt: inicioDoMesSeguinte(fimMes) } },
          orderBy: [{ data: "asc" }, { descricao: "asc" }],
        }),
  ]);

  let resultado: ResultadoRelatorio;
  try {
    resultado = calcularRelatorio({ entradas, saidas });
  } catch (e) {
    if (e instanceof RateioErro) return { erro: e.message };
    throw e;
  }

  const porCategoria = new Map<string, number>();
  for (const s of saidas) {
    const c = s.categoria ?? "Sem categoria";
    porCategoria.set(c, (porCategoria.get(c) ?? 0) + s.valorCentavos);
  }

  const porTurma = new Map<string, LinhaTurma & { turmaId: string | null }>();
  for (const e of entradas) {
    const nome = e.turma?.nome ?? "Sem modalidade";
    const chave = e.turmaId ?? SEM_TURMA;
    const linha = porTurma.get(chave) ?? { turmaId: e.turmaId, turma: nome, quantidade: 0, valorCentavos: 0 };
    linha.quantidade += 1;
    linha.valorCentavos += e.valorCentavos;
    porTurma.set(chave, linha);
  }

  let rateio: ResultadoRateioModalidade | null = null;
  if (participantes) {
    try {
      rateio = calcularRateioPorModalidade(
        [...porTurma.values()].map((t) => ({ turmaId: t.turmaId, nome: t.turma, valorCentavos: t.valorCentavos })),
        participantes,
      );
    } catch (e) {
      if (e instanceof RateioErro) return { erro: e.message };
      throw e;
    }
  }

  const periodo =
    filtro.de === filtro.ate ? formatarMes(inicio) : `${formatarMes(inicio)} a ${formatarMes(fimMes)}`;

  return {
    dados: {
      periodo,
      professor: professor?.nome ?? null,
      rateio,
      saldoEscolaCentavos: (rateio ? rateio.escolaCentavos : resultado.totalEntradasCentavos) - resultado.totalSaidasCentavos,
      turmasEscolhidas: todas
        ? null
        : marcadas.map((t) => (t === SEM_TURMA ? "Sem modalidade" : turmas.find((x) => x.id === t)!.nome)),
      porTurma: [...porTurma.values()].map(({ turma, quantidade, valorCentavos }) => ({ turma, quantidade, valorCentavos })).sort((a, b) =>
        a.turma === "Sem modalidade" ? 1 : b.turma === "Sem modalidade" ? -1 : a.turma.localeCompare(b.turma, "pt-BR"),
      ),
      resultado,
      entradas: entradas.map((e) => ({
        aluno: e.titulo ?? e.aluno?.nome ?? "",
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
