"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { texto, type EstadoForm } from "@/lib/form";
import { exigirFinanceiro, exigirUsuario } from "@/lib/sessao";
import { textoParaData } from "@/lib/datas";
import { conferirFaixas, diaBr, lerDia, lerHora, type Faixa } from "@/lib/agenda";
import { reaisParaCentavos } from "@/lib/dinheiro";
import { AVISO_OUTRO_PROFESSOR } from "@/lib/chamada";
import { podeNaAula } from "@/lib/permissaoChamada";

/** O professor faz a chamada das aulas dele; financeiro e administração, de todas, e só eles editam horários e modalidades. */

function lerHorario(form: FormData) {
  const diaSemana = Number(texto(form, "diaSemana"));
  const horaInicio = lerHora(texto(form, "horaInicio"));
  const fimTexto = texto(form, "horaFim");
  const horaFim = fimTexto ? lerHora(fimTexto) : null;
  if (!Number.isInteger(diaSemana) || diaSemana < 0 || diaSemana > 6) return { erro: "Escolha o dia da semana." } as const;
  if (!horaInicio) return { erro: "Informe a hora de início (ex.: 15:00)." } as const;
  if (fimTexto && !horaFim) return { erro: "Hora de término inválida (ex.: 16:00)." } as const;
  if (horaFim && horaFim <= horaInicio) return { erro: "O término precisa ser depois do início." } as const;
  return { dados: { diaSemana, horaInicio, horaFim } } as const;
}

export async function criarHorario(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const turmaId = texto(form, "turmaId");
  if (!turmaId) return { erro: "Escolha a modalidade." };
  const lido = lerHorario(form);
  if ("erro" in lido) return { erro: lido.erro };
  const turma = await db.turma.findUnique({ where: { id: turmaId }, select: { id: true } });
  if (!turma) return { erro: "Modalidade não encontrada." };
  await db.horarioTurma.create({ data: { turmaId, ...lido.dados } });
  revalidatePath("/agenda", "layout");
  return { erro: undefined };
}

export async function atualizarHorario(id: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const lido = lerHorario(form);
  if ("erro" in lido) return { erro: lido.erro };
  await db.horarioTurma.update({ where: { id }, data: lido.dados });
  revalidatePath("/agenda", "layout");
  return { erro: undefined };
}

export async function excluirHorario(id: string): Promise<void> {
  await exigirFinanceiro();
  await db.horarioTurma.deleteMany({ where: { id } });
  revalidatePath("/agenda", "layout");
}

function lerAula(turmaId: string, dia: string, hora: string) {
  const d = lerDia(dia);
  const h = lerHora(hora);
  if (!turmaId || !d || !h) throw new Error("Aula inválida.");
  return { turmaId, data: textoParaData(d)!, hora: h };
}

/**
 * Aula experimental marcada pelo aluno: a entrada acompanha a presença. Com presença, é
 * criada (se tiver valor); com falta ou sem marcação, sai.
 */
async function acertarEntradaAgendada(tx: Prisma.TransactionClient, aula: ReturnType<typeof lerAula>, alunoId: string, nomeUsuario: string) {
  const p = await tx.presenca.findUnique({
    where: { turmaId_data_hora_alunoId: { ...aula, alunoId } },
    include: { turma: { select: { experimentalCentavos: true } } },
  });
  if (!p?.agendadaEm) return;
  if (p.presente !== true) {
    if (p.entradaId) await tx.entrada.deleteMany({ where: { id: p.entradaId } });
    return;
  }
  // Marcada quando a modalidade ainda não tinha valor: vale o do cadastro agora.
  const valorCentavos = p.valorCentavos ?? p.turma.experimentalCentavos;
  if (p.entradaId || !valorCentavos) return;
  const entrada = await tx.entrada.create({
    data: {
      alunoId,
      turmaId: aula.turmaId,
      competencia: new Date(Date.UTC(aula.data.getUTCFullYear(), aula.data.getUTCMonth(), 1)),
      dataPagamento: aula.data,
      valorCentavos,
      formaPagamento: "OUTRO",
      observacoes: `Aula experimental em ${diaBr(aula.data.toISOString().slice(0, 10))} ${aula.hora} (marcada pelo aluno, presença por ${nomeUsuario})`,
    },
  });
  await tx.presenca.update({ where: { id: p.id }, data: { valorCentavos, entradaId: entrada.id } });
}

/** Marca presença (true), falta (false) ou limpa (null) de um aluno numa aula. */
export async function marcarPresenca(turmaId: string, dia: string, hora: string, alunoId: string, presente: boolean | null) {
  const usuario = await exigirUsuario();
  const aula = lerAula(turmaId, dia, hora);
  if (!(await podeNaAula(usuario, turmaId, dia, aula.hora))) throw new Error(AVISO_OUTRO_PROFESSOR);
  await db.$transaction(async (tx) => {
    await tx.presenca.upsert({
      where: { turmaId_data_hora_alunoId: { ...aula, alunoId } },
      create: { ...aula, alunoId, presente, registradoPorId: usuario.usuarioId },
      update: { presente, registradoPorId: usuario.usuarioId },
    });
    await acertarEntradaAgendada(tx, aula, alunoId, usuario.nome);
  });
  revalidatePath("/agenda", "layout");
  revalidatePath("/entradas");
}

/** Marca todos da lista como presentes (quem já tem falta marcada continua com falta). */
export async function marcarTodosPresentes(turmaId: string, dia: string, hora: string, alunoIds: string[]) {
  const usuario = await exigirUsuario();
  const aula = lerAula(turmaId, dia, hora);
  if (!(await podeNaAula(usuario, turmaId, dia, aula.hora))) throw new Error(AVISO_OUTRO_PROFESSOR);
  const existentes = await db.presenca.findMany({ where: { ...aula, alunoId: { in: alunoIds } } });
  const comRegistro = new Map(existentes.map((p) => [p.alunoId, p]));
  const agendados = existentes.filter((p) => p.agendadaEm && p.presente === null);
  await db.$transaction(async (tx) => {
    await Promise.all([
      ...alunoIds
        .filter((id) => !comRegistro.has(id))
        .map((alunoId) => tx.presenca.create({ data: { ...aula, alunoId, presente: true, registradoPorId: usuario.usuarioId } })),
      ...existentes
        .filter((p) => p.presente === null)
        .map((p) => tx.presenca.update({ where: { id: p.id }, data: { presente: true, registradoPorId: usuario.usuarioId } })),
    ]);
    for (const p of agendados) await acertarEntradaAgendada(tx, aula, p.alunoId, usuario.nome);
  });
  revalidatePath("/agenda", "layout");
  revalidatePath("/entradas");
}

export type TipoInclusao = "experimental" | "particular" | "avulso";

export interface InclusaoAula {
  /** Aluno já cadastrado... */
  alunoId?: string;
  /** ...ou um aluno novo (só o nome e, se quiser, o telefone). */
  nomeNovo?: string;
  telefone?: string;
  tipo: TipoInclusao;
  /** Valor da aula experimental ou particular, em reais ("40,00"). */
  valor?: string;
}

/**
 * Inclui um aluno que não é da modalidade só nesta aula (já com presença).
 * Na aula experimental ou particular, o valor cobrado é obrigatório; se for maior que zero,
 * vira uma entrada no financeiro (mês da aula).
 */
export async function adicionarNaAula(turmaId: string, dia: string, hora: string, dados: InclusaoAula): Promise<{ erro?: string }> {
  const usuario = await exigirUsuario();
  const aula = lerAula(turmaId, dia, hora);
  if (!(await podeNaAula(usuario, turmaId, dia, aula.hora))) return { erro: AVISO_OUTRO_PROFESSOR };

  let valorCentavos: number | null = null;
  const experimental = dados.tipo === "experimental";
  const particular = dados.tipo === "particular";
  const nomeAula = particular ? "Aula particular" : "Aula experimental";
  if (experimental || particular) {
    const v = (dados.valor ?? "").trim();
    valorCentavos = v === "0" || v === "0,00" ? 0 : reaisParaCentavos(v);
    if (valorCentavos === null) return { erro: `Informe o valor da ${nomeAula.toLowerCase()} (use 0 se for gratuita).` };
  }

  let alunoId = dados.alunoId ?? "";
  const nomeNovo = (dados.nomeNovo ?? "").trim();
  if (!alunoId && !nomeNovo) return { erro: "Escolha o aluno ou digite o nome de um aluno novo." };

  const ja = alunoId ? await db.presenca.findUnique({ where: { turmaId_data_hora_alunoId: { ...aula, alunoId } } }) : null;
  if (ja) return { erro: "Este aluno já está nesta aula." };

  await db.$transaction(async (tx) => {
    if (!alunoId) {
      const novo = await tx.aluno.create({
        data: { nome: nomeNovo, telefone: (dados.telefone ?? "").trim() || null, observacoes: experimental || particular ? `${nomeAula} em ${diaBr(dia)}` : null },
      });
      alunoId = novo.id;
    }
    let entradaId: string | null = null;
    if (valorCentavos) {
      const entrada = await tx.entrada.create({
        data: {
          alunoId,
          turmaId,
          competencia: new Date(Date.UTC(aula.data.getUTCFullYear(), aula.data.getUTCMonth(), 1)),
          dataPagamento: aula.data,
          valorCentavos,
          formaPagamento: "OUTRO",
          observacoes: `${nomeAula} em ${diaBr(dia)} ${hora} (lançada por ${usuario.nome})`,
        },
      });
      entradaId = entrada.id;
    }
    await tx.presenca.create({
      data: { ...aula, alunoId, presente: true, avulso: true, experimental, particular, valorCentavos, entradaId, registradoPorId: usuario.usuarioId },
    });
  });
  revalidatePath("/agenda", "layout");
  revalidatePath("/entradas");
  return {};
}

/** Tira um aluno avulso (ou experimental, ou particular) da aula; a entrada gerada por ela também sai. */
export async function removerAvulso(turmaId: string, dia: string, hora: string, alunoId: string) {
  const usuario = await exigirUsuario();
  const aula = lerAula(turmaId, dia, hora);
  if (!(await podeNaAula(usuario, turmaId, dia, aula.hora))) throw new Error(AVISO_OUTRO_PROFESSOR);
  const p = await db.presenca.findUnique({ where: { turmaId_data_hora_alunoId: { ...aula, alunoId } } });
  if (!p?.avulso) return;
  await db.$transaction([
    db.presenca.delete({ where: { id: p.id } }),
    ...(p.entradaId ? [db.entrada.deleteMany({ where: { id: p.entradaId } })] : []),
  ]);
  revalidatePath("/agenda", "layout");
  revalidatePath("/entradas");
}

// ---------- Assistente "Nova aula" ----------

/** Cria uma turma (modalidade) só com o nome, a partir do assistente. */
export async function criarModalidade(nome: string): Promise<{ erro?: string; turma?: { id: string; nome: string; profissionalId: string | null; capacidade: number | null } }> {
  await exigirFinanceiro();
  const n = nome.trim();
  if (!n) return { erro: "Informe o nome da modalidade." };
  const turma = await db.turma.create({ data: { nome: n }, select: { id: true, nome: true, profissionalId: true, capacidade: true } });
  revalidatePath("/turmas");
  return { turma };
}

export interface NovaAulaDados {
  turmaId: string;
  instrutorIds: string[];
  vagas: number;
  vagasExperimentais: number;
  quinzenal: boolean;
  dataInicio: string; // "AAAA-MM-DD"
  dataFim: string | null;
  dias: Record<number, Faixa[]>; // 0 = domingo ... 6 = sábado
}

/** Cria um horário recorrente para cada faixa de cada dia escolhido. */
export async function criarAulaRecorrente(dados: NovaAulaDados): Promise<{ erro?: string; criados?: number }> {
  await exigirFinanceiro();
  const turma = await db.turma.findUnique({ where: { id: dados.turmaId }, select: { id: true } });
  if (!turma) return { erro: "Escolha a modalidade." };
  const instrutorIds = [...new Set(dados.instrutorIds)];
  if (instrutorIds.length === 0) return { erro: "Escolha pelo menos um instrutor." };
  const achados = await db.profissional.count({ where: { id: { in: instrutorIds } } });
  if (achados !== instrutorIds.length) return { erro: "Instrutor não encontrado." };
  if (!Number.isInteger(dados.vagas) || dados.vagas < 1) return { erro: "Informe o total de vagas." };
  if (!Number.isInteger(dados.vagasExperimentais) || dados.vagasExperimentais < 0 || dados.vagasExperimentais > dados.vagas) {
    return { erro: "As vagas experimentais não podem passar do total de vagas." };
  }
  const dias: Record<number, Faixa[]> = {};
  for (const [d, faixas] of Object.entries(dados.dias ?? {})) {
    const n = Number(d);
    if (!Number.isInteger(n) || n < 0 || n > 6 || !Array.isArray(faixas)) return { erro: "Dia da semana inválido." };
    dias[n] = faixas.map((f) => ({ inicio: lerHora(f.inicio) ?? "", fim: lerHora(f.fim) ?? "" }));
  }
  const problema = conferirFaixas(dias);
  if (problema) return { erro: problema };
  const inicio = lerDia(dados.dataInicio);
  if (!inicio) return { erro: "Informe a data de início." };
  const fim = dados.dataFim ? lerDia(dados.dataFim) : null;
  if (dados.dataFim && !fim) return { erro: "Data de término inválida." };
  if (fim && fim < inicio) return { erro: "A data de término precisa ser depois da data de início." };

  const comuns = {
    turmaId: turma.id,
    quinzenal: Boolean(dados.quinzenal),
    dataInicio: textoParaData(inicio)!,
    dataFim: fim ? textoParaData(fim)! : null,
    vagas: dados.vagas,
    vagasExperimentais: dados.vagasExperimentais,
    instrutores: { connect: instrutorIds.map((id) => ({ id })) },
  };
  const criar = Object.entries(dias).flatMap(([d, faixas]) =>
    faixas.map((f) => db.horarioTurma.create({ data: { ...comuns, diaSemana: Number(d), horaInicio: f.inicio, horaFim: f.fim } })),
  );
  await db.$transaction(criar);
  revalidatePath("/agenda", "layout");
  return { criados: criar.length };
}

/** Observações da aula (modalidade + dia + hora). Texto vazio apaga. */
export async function salvarObservacaoAula(
  turmaId: string,
  dia: string,
  hora: string,
  _: EstadoForm,
  form: FormData,
): Promise<EstadoForm & { salvo?: boolean }> {
  const usuario = await exigirUsuario();
  const aula = lerAula(turmaId, dia, hora);
  if (!(await podeNaAula(usuario, turmaId, dia, aula.hora))) return { erro: AVISO_OUTRO_PROFESSOR };
  const obs = texto(form, "observacoes");
  if (obs) {
    await db.observacaoAula.upsert({
      where: { turmaId_data_hora: aula },
      create: { ...aula, texto: obs },
      update: { texto: obs },
    });
  } else {
    await db.observacaoAula.deleteMany({ where: aula });
  }
  revalidatePath("/agenda", "layout");
  return { salvo: true };
}
