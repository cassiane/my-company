"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { texto, type EstadoForm } from "@/lib/form";
import { exigirUsuario } from "@/lib/sessao";
import { textoParaData } from "@/lib/datas";
import { conferirFaixas, lerDia, lerHora, type Faixa } from "@/lib/agenda";

/** Professores, financeiro e administração podem editar a agenda e fazer a chamada. */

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
  await exigirUsuario();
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
  await exigirUsuario();
  const lido = lerHorario(form);
  if ("erro" in lido) return { erro: lido.erro };
  await db.horarioTurma.update({ where: { id }, data: lido.dados });
  revalidatePath("/agenda", "layout");
  return { erro: undefined };
}

export async function excluirHorario(id: string): Promise<void> {
  await exigirUsuario();
  await db.horarioTurma.deleteMany({ where: { id } });
  revalidatePath("/agenda", "layout");
}

function lerAula(turmaId: string, dia: string, hora: string) {
  const d = lerDia(dia);
  const h = lerHora(hora);
  if (!turmaId || !d || !h) throw new Error("Aula inválida.");
  return { turmaId, data: textoParaData(d)!, hora: h };
}

/** Marca presença (true), falta (false) ou limpa (null) de um aluno numa aula. */
export async function marcarPresenca(turmaId: string, dia: string, hora: string, alunoId: string, presente: boolean | null) {
  const usuario = await exigirUsuario();
  const aula = lerAula(turmaId, dia, hora);
  await db.presenca.upsert({
    where: { turmaId_data_hora_alunoId: { ...aula, alunoId } },
    create: { ...aula, alunoId, presente, registradoPorId: usuario.usuarioId },
    update: { presente, registradoPorId: usuario.usuarioId },
  });
  revalidatePath("/agenda", "layout");
}

/** Marca todos da lista como presentes (quem já tem falta marcada continua com falta). */
export async function marcarTodosPresentes(turmaId: string, dia: string, hora: string, alunoIds: string[]) {
  const usuario = await exigirUsuario();
  const aula = lerAula(turmaId, dia, hora);
  const existentes = await db.presenca.findMany({ where: { ...aula, alunoId: { in: alunoIds } } });
  const comRegistro = new Map(existentes.map((p) => [p.alunoId, p]));
  await db.$transaction([
    ...alunoIds
      .filter((id) => !comRegistro.has(id))
      .map((alunoId) => db.presenca.create({ data: { ...aula, alunoId, presente: true, registradoPorId: usuario.usuarioId } })),
    ...existentes
      .filter((p) => p.presente === null)
      .map((p) => db.presenca.update({ where: { id: p.id }, data: { presente: true, registradoPorId: usuario.usuarioId } })),
  ]);
  revalidatePath("/agenda", "layout");
}

/** Inclui um aluno que não é da turma só nesta aula (já marcado como presente). */
export async function adicionarAvulso(turmaId: string, dia: string, hora: string, alunoId: string) {
  const usuario = await exigirUsuario();
  const aula = lerAula(turmaId, dia, hora);
  await db.presenca.upsert({
    where: { turmaId_data_hora_alunoId: { ...aula, alunoId } },
    create: { ...aula, alunoId, presente: true, avulso: true, registradoPorId: usuario.usuarioId },
    update: {},
  });
  revalidatePath("/agenda", "layout");
}

/** Tira um aluno avulso da aula. */
export async function removerAvulso(turmaId: string, dia: string, hora: string, alunoId: string) {
  await exigirUsuario();
  const aula = lerAula(turmaId, dia, hora);
  await db.presenca.deleteMany({ where: { ...aula, alunoId, avulso: true } });
  revalidatePath("/agenda", "layout");
}

// ---------- Assistente "Nova aula" ----------

/** Cria uma turma (modalidade) só com o nome, a partir do assistente. */
export async function criarModalidade(nome: string): Promise<{ erro?: string; turma?: { id: string; nome: string; profissionalId: string | null; capacidade: number | null } }> {
  await exigirUsuario();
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
  await exigirUsuario();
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
