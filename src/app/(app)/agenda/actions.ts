"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { texto, type EstadoForm } from "@/lib/form";
import { exigirUsuario } from "@/lib/sessao";
import { textoParaData } from "@/lib/datas";
import { lerDia, lerHora } from "@/lib/agenda";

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
  if (!turmaId) return { erro: "Escolha a turma." };
  const lido = lerHorario(form);
  if ("erro" in lido) return { erro: lido.erro };
  const turma = await db.turma.findUnique({ where: { id: turmaId }, select: { id: true } });
  if (!turma) return { erro: "Turma não encontrada." };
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
