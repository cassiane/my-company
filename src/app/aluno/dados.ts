import "server-only";
import type { Prisma } from "@prisma/client";
import { aconteceNoDia, aulasDoDia, chaveAula, hojeSP, horaSP } from "@/lib/agenda";
import { diasEntre, fimDoMes, podeRepor, type Momento } from "@/lib/areaAluno";
import { textoParaData } from "@/lib/datas";
import { db } from "@/lib/db";
import { frequentaHorario } from "@/lib/matriculas";
import { carregarOcupacao } from "@/lib/vagas";

const paraDia = (d: Date) => d.toISOString().slice(0, 10);
const comInstrutores = { include: { instrutores: { select: { nome: true }, orderBy: { nome: "asc" } } } } as const satisfies Prisma.HorarioTurmaFindManyArgs;
const turmaDaAula = { select: { id: true, nome: true, profissional: { select: { nome: true } }, horarios: comInstrutores } } as const;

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
  const chave = (alunoId: string, turmaId: string, dia: string, hora: string) => `${alunoId}|${chaveAula(turmaId, dia, hora)}`;
  const registros = new Map(presencas.map((p) => [chave(p.alunoId, p.turmaId, paraDia(p.data), p.hora), p]));
  const avisos = new Map(reposicoes.map((r) => [chave(r.alunoId, r.turmaId, paraDia(r.data), r.hora), r]));

  const aulas = new Map<string, AulaDoAluno>();
  function incluir(alunoId: string, turma: (typeof matriculas)[number]["turma"], dia: string, hora: string) {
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
      reposicaoId: p?.reposicaoId ?? null,
      checkin: !!p?.checkinEm,
      presente: p?.presente ?? null,
      remarcada: r
        ? { id: r.id, destino: r.destino ? { turmaNome: r.destino.turma.nome, dia: paraDia(r.destino.data), hora: r.destino.hora } : null }
        : null,
    });
  }
  for (const m of matriculas) {
    for (const dia of diasEntre(de, ate)) {
      if (dia < paraDia(m.dataInicio)) continue;
      for (const h of aulasDoDia(m.turma.horarios, dia)) if (frequentaHorario(m.horarios, h.id)) incluir(m.alunoId, m.turma, dia, h.horaInicio);
    }
  }
  for (const p of presencas) if (p.avulso) incluir(p.alunoId, p.turma, paraDia(p.data), p.hora);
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
 * Aulas em que o aluno pode repor: mesmo mês da aula perdida, ainda não começadas,
 * com vaga e fora dos horários que ele já frequenta (outro horário da mesma modalidade vale).
 * `so` limita a uma aula (conferência na hora de gravar).
 */
export async function opcoesReposicao(
  alunoId: string,
  origem: Momento,
  so?: { turmaId: string; dia: string; hora: string },
  banco: Prisma.TransactionClient = db,
): Promise<OpcaoReposicao[]> {
  const agora = agoraSP();
  const inicioDoMes = `${origem.dia.slice(0, 7)}-01`;
  const de = so?.dia ?? (agora.dia > inicioDoMes ? agora.dia : inicioDoMes);
  const ate = so?.dia ?? fimDoMes(origem.dia);
  if (de > ate) return [];
  const turmas = await banco.turma.findMany({
    where: { ativa: true, ...(so && { id: so.turmaId }), horarios: { some: {} } },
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
