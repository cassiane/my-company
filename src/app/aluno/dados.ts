import "server-only";
import type { Prisma } from "@prisma/client";
import { aconteceNoDia, aulasDoDia, chaveAula, hojeSP, horaSP, somarDias } from "@/lib/agenda";
import { diasEntre, fimDoMes, jaComecou, podeRepor, type Momento } from "@/lib/areaAluno";
import { textoParaData } from "@/lib/datas";
import { db } from "@/lib/db";
import { frequentaHorario } from "@/lib/matriculas";
import { carregarOcupacao } from "@/lib/vagas";

const paraDia = (d: Date) => d.toISOString().slice(0, 10);
/** Até quantos dias à frente dá para marcar aula experimental. */
const DIAS_EXPERIMENTAL = 60;

const comInstrutores = { include: { instrutores: { select: { nome: true }, orderBy: { nome: "asc" } } } } as const satisfies Prisma.HorarioTurmaFindManyArgs;
const turmaDaAula = { select: { id: true, nome: true, categoria: true, profissional: { select: { nome: true } }, horarios: comInstrutores } } as const;

export function agoraSP(): Momento {
  return { dia: hojeSP(), hora: horaSP() };
}

export interface AulaDoAluno extends Momento {
  alunoId: string;
  alunoNome: string;
  turmaId: string;
  turmaNome: string;
  horaFim: string | null;
  professores: string | null;
  /** Entrou só nesta aula (avulso, experimental ou reposição). */
  avulsa: boolean;
  experimental: boolean;
  /** Há outro horário desta modalidade ou da categoria dela, fora os que ele frequenta, para repor. */
  podeRemarcar: boolean;
  /** Preenchido quando esta aula repõe outra. */
  reposicaoId: string | null;
  checkin: boolean;
  presente: boolean | null;
  /** O aluno avisou que não vem a esta aula. */
  remarcada: { id: string; destino: { turmaNome: string; dia: string; hora: string } | null } | null;
}

/** Aulas dos alunos no período: as das matrículas ativas e as avulsas. */
export async function carregarAulas(alunos: { id: string; nome: string }[], de: string, ate: string): Promise<AulaDoAluno[]> {
  const ids = alunos.map((a) => a.id);
  const nomes = new Map(alunos.map((a) => [a.id, a.nome]));
  const data = { gte: textoParaData(de)!, lte: textoParaData(ate)! };
  const [matriculas, presencas, reposicoes] = await Promise.all([
    db.matricula.findMany({ where: { alunoId: { in: ids }, situacao: "ATIVA", turma: { ativa: true } }, include: { turma: turmaDaAula, horarios: { select: { horarioId: true } } } }),
    db.presenca.findMany({ where: { alunoId: { in: ids }, data }, include: { turma: turmaDaAula } }),
    db.reposicao.findMany({
      where: { alunoId: { in: ids }, data },
      include: { destino: { include: { turma: { select: { nome: true } } } } },
    }),
  ]);
  // Aulas das outras modalidades da mesma categoria também servem para repor.
  const categorias = [...new Set(matriculas.flatMap((m) => m.turma.categoria ?? []))];
  const daCategoria = categorias.length
    ? await db.turma.findMany({ where: { categoria: { in: categorias }, ativa: true }, select: { id: true, categoria: true, horarios: { select: { id: true, dataFim: true } } } })
    : [];
  const chave = (alunoId: string, turmaId: string, dia: string, hora: string) => `${alunoId}|${chaveAula(turmaId, dia, hora)}`;
  const registros = new Map(presencas.map((p) => [chave(p.alunoId, p.turmaId, paraDia(p.data), p.hora), p]));
  const avisos = new Map(reposicoes.map((r) => [chave(r.alunoId, r.turmaId, paraDia(r.data), r.hora), r]));

  const aulas = new Map<string, AulaDoAluno>();
  function incluir(alunoId: string, turma: (typeof matriculas)[number]["turma"], dia: string, hora: string, podeRemarcar: boolean) {
    const k = chave(alunoId, turma.id, dia, hora);
    if (aulas.has(k)) return;
    const h = turma.horarios.find((x) => x.horaInicio === hora && aconteceNoDia(x, dia));
    const p = registros.get(k);
    const r = avisos.get(k);
    aulas.set(k, {
      alunoId,
      alunoNome: nomes.get(alunoId)!,
      turmaId: turma.id,
      turmaNome: turma.nome,
      dia,
      hora,
      horaFim: h?.horaFim ?? null,
      professores: h?.instrutores.length ? h.instrutores.map((i) => i.nome).join(" · ") : (turma.profissional?.nome ?? null),
      avulsa: p?.avulso ?? false,
      experimental: p?.experimental ?? false,
      podeRemarcar,
      reposicaoId: p?.reposicaoId ?? null,
      checkin: !!p?.checkinEm,
      presente: p?.presente ?? null,
      remarcada: r
        ? { id: r.id, destino: r.destino ? { turmaNome: r.destino.turma.nome, dia: paraDia(r.destino.data), hora: r.destino.hora } : null }
        : null,
    });
  }
  for (const m of matriculas) {
    const turmas = m.turma.categoria ? daCategoria.filter((t) => t.categoria === m.turma.categoria) : [m.turma];
    const temOutroHorario = turmas.some((t) => {
      const matricula = matriculas.find((x) => x.alunoId === m.alunoId && x.turmaId === t.id);
      return t.horarios.some((h) => !(matricula && frequentaHorario(matricula.horarios, h.id)) && (!h.dataFim || paraDia(h.dataFim) >= de));
    });
    for (const dia of diasEntre(de, ate)) {
      if (dia < paraDia(m.dataInicio)) continue;
      for (const h of aulasDoDia(m.turma.horarios, dia)) if (frequentaHorario(m.horarios, h.id)) incluir(m.alunoId, m.turma, dia, h.horaInicio, temOutroHorario);
    }
  }
  for (const p of presencas) if (p.avulso) incluir(p.alunoId, p.turma, paraDia(p.data), p.hora, false);
  return [...aulas.values()].sort(
    (a, b) => a.dia.localeCompare(b.dia) || a.hora.localeCompare(b.hora) || a.alunoNome.localeCompare(b.alunoNome, "pt-BR"),
  );
}

/** Uma aula específica do aluno, ou null se ele não está nela. */
export async function buscarAula(aluno: { id: string; nome: string }, turmaId: string, dia: string, hora: string) {
  return (await carregarAulas([aluno], dia, dia)).find((a) => a.turmaId === turmaId && a.hora === hora) ?? null;
}

export interface OpcaoReposicao extends Momento {
  turmaId: string;
  turmaNome: string;
  horaFim: string | null;
  professores: string | null;
  /** null = modalidade sem limite de vagas. */
  vagasLivres: number | null;
}

/**
 * Aulas em que o aluno pode repor: mesma modalidade ou categoria e mesmo mês da aula perdida,
 * ainda não começadas, com vaga e fora dos horários que ele já frequenta.
 * `so` limita a uma aula (conferência na hora de gravar).
 */
export async function opcoesReposicao(
  alunoId: string,
  origem: Momento & { turmaId: string },
  so?: Momento & { turmaId: string },
  banco: Prisma.TransactionClient = db,
): Promise<OpcaoReposicao[]> {
  const agora = agoraSP();
  const inicioDoMes = `${origem.dia.slice(0, 7)}-01`;
  const de = so?.dia ?? (agora.dia > inicioDoMes ? agora.dia : inicioDoMes);
  const ate = so?.dia ?? fimDoMes(origem.dia);
  if (de > ate) return [];
  const { categoria } = await banco.turma.findUniqueOrThrow({ where: { id: origem.turmaId }, select: { categoria: true } });
  const turmas = await banco.turma.findMany({
    where: { AND: [categoria ? { categoria } : { id: origem.turmaId }, so ? { id: so.turmaId } : {}], ativa: true, horarios: { some: {} } },
    select: { ...turmaDaAula.select, capacidade: true, alunos: { where: { alunoId, situacao: "ATIVA" }, select: { horarios: { select: { horarioId: true } } } } },
  });
  const ids = turmas.map((t) => t.id);
  const [ocupados, minhas] = await Promise.all([
    carregarOcupacao(banco, ids, de, ate),
    banco.presenca.findMany({
      where: { alunoId, data: { gte: textoParaData(de)!, lte: textoParaData(ate)! } },
      select: { turmaId: true, data: true, hora: true },
    }),
  ]);
  const jaEstou = new Set(minhas.map((p) => chaveAula(p.turmaId, paraDia(p.data), p.hora)));

  const opcoes: OpcaoReposicao[] = [];
  for (const dia of diasEntre(de, ate)) {
    for (const t of turmas) {
      for (const h of aulasDoDia(t.horarios, dia)) {
        const hora = h.horaInicio;
        if (so && hora !== so.hora) continue;
        if (!podeRepor(origem, { dia, hora }, agora) || jaEstou.has(chaveAula(t.id, dia, hora))) continue;
        if (t.alunos.some((m) => frequentaHorario(m.horarios, h.id))) continue;
        const vagas = h.vagas ?? t.capacidade;
        const vagasLivres = vagas == null ? null : vagas - ocupados(t.id, dia, hora, h.id);
        if (vagasLivres != null && vagasLivres <= 0) continue;
        opcoes.push({
          turmaId: t.id,
          turmaNome: t.nome,
          dia,
          hora,
          horaFim: h.horaFim,
          professores: h.instrutores.length ? h.instrutores.map((i) => i.nome).join(" · ") : (t.profissional?.nome ?? null),
          vagasLivres,
        });
      }
    }
  }
  return opcoes.sort((a, b) => a.dia.localeCompare(b.dia) || a.hora.localeCompare(b.hora) || a.turmaNome.localeCompare(b.turmaNome, "pt-BR"));
}

/**
 * Aulas em que dá para marcar a experimental: dos próximos 60 dias, ainda não começadas e com vaga.
 * Se o horário reserva vagas para experimentais, vale também esse limite.
 * `so` limita a uma aula (conferência na hora de gravar).
 */
export async function opcoesExperimental(turmaId: string, so?: Momento, banco: Prisma.TransactionClient = db): Promise<OpcaoReposicao[]> {
  const agora = agoraSP();
  const limite = somarDias(agora.dia, DIAS_EXPERIMENTAL);
  const de = so?.dia ?? agora.dia;
  const ate = so?.dia ?? limite;
  if (de < agora.dia || ate > limite) return [];
  const t = await banco.turma.findFirst({ where: { id: turmaId, ativa: true }, select: { ...turmaDaAula.select, capacidade: true } });
  if (!t) return [];
  const [ocupados, marcadas] = await Promise.all([
    carregarOcupacao(banco, [turmaId], de, ate),
    banco.presenca.findMany({
      where: { turmaId, experimental: true, data: { gte: textoParaData(de)!, lte: textoParaData(ate)! } },
      select: { data: true, hora: true },
    }),
  ]);
  const opcoes: OpcaoReposicao[] = [];
  for (const dia of diasEntre(de, ate)) {
    for (const h of aulasDoDia(t.horarios, dia)) {
      const hora = h.horaInicio;
      if ((so && hora !== so.hora) || jaComecou({ dia, hora }, agora)) continue;
      const vagas = h.vagas ?? t.capacidade;
      const experimentais = marcadas.filter((p) => paraDia(p.data) === dia && p.hora === hora).length;
      const livres = Math.min(vagas == null ? Infinity : vagas - ocupados(t.id, dia, hora, h.id), h.vagasExperimentais ? h.vagasExperimentais - experimentais : Infinity);
      if (livres <= 0) continue;
      opcoes.push({
        turmaId: t.id,
        turmaNome: t.nome,
        dia,
        hora,
        horaFim: h.horaFim,
        professores: h.instrutores.length ? h.instrutores.map((i) => i.nome).join(" · ") : (t.profissional?.nome ?? null),
        vagasLivres: Number.isFinite(livres) ? livres : null,
      });
    }
  }
  return opcoes;
}

/**
 * Modalidades em que o aluno não pode marcar experimental: já é (ou foi) matriculado, já fez
 * ou já tem uma marcada. Quem faltou pode marcar de novo.
 */
export async function semExperimental(alunoId: string, banco: Prisma.TransactionClient = db): Promise<Set<string>> {
  const [matriculas, aulas] = await Promise.all([
    banco.matricula.findMany({ where: { alunoId }, select: { turmaId: true } }),
    banco.presenca.findMany({ where: { alunoId, experimental: true, OR: [{ presente: null }, { presente: true }] }, select: { turmaId: true } }),
  ]);
  return new Set([...matriculas, ...aulas].map((x) => x.turmaId));
}
