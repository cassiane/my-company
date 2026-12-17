"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { reaisParaCentavos } from "@/lib/dinheiro";
import { marcado, texto, textoOuNulo, type EstadoForm } from "@/lib/form";
import { exigirAdmin, exigirUsuario } from "@/lib/sessao";
import { veFinanceiro } from "@/lib/token";

function lerCapacidade(valor: string): number | null {
  const n = Number(valor);
  return valor && Number.isInteger(n) && n > 0 ? n : null;
}

function lerTurma(form: FormData, podeValor: boolean) {
  const nome = texto(form, "nome");
  if (!nome) return { erro: "Informe o nome da modalidade." } as const;
  const cap = texto(form, "capacidade");
  if (cap && lerCapacidade(cap) === null) return { erro: "Vagas precisa ser um número inteiro maior que zero." } as const;

  // Quem não vê valores (professores) não mexe na mensalidade.
  let mensalidadeCentavos: number | null | undefined = undefined;
  if (podeValor) {
    const valor = texto(form, "mensalidade");
    mensalidadeCentavos = valor ? reaisParaCentavos(valor) : null;
    if (valor && mensalidadeCentavos === null) return { erro: "Valor da mensalidade inválido." } as const;
  }
  return {
    dados: {
      nome,
      descricao: textoOuNulo(form, "descricao"),
      diasHorario: textoOuNulo(form, "diasHorario"),
      profissionalId: textoOuNulo(form, "profissionalId"),
      capacidade: lerCapacidade(texto(form, "capacidade")),
      ativa: marcado(form, "ativa"),
      ...(mensalidadeCentavos !== undefined && { mensalidadeCentavos }),
    },
    alunoIds: form.getAll("alunos").map(String),
  } as const;
}

export async function criarTurma(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const usuario = await exigirUsuario();
  const lido = lerTurma(form, veFinanceiro(usuario.papel));
  if ("erro" in lido) return { erro: lido.erro };
  await db.turma.create({
    data: { ...lido.dados, alunos: { create: lido.alunoIds.map((alunoId) => ({ alunoId })) } },
  });
  revalidatePath("/turmas");
  redirect("/turmas");
}

export async function atualizarTurma(id: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  const usuario = await exigirUsuario();
  const lido = lerTurma(form, veFinanceiro(usuario.papel));
  if ("erro" in lido) return { erro: lido.erro };
  await db.$transaction([
    db.turma.update({ where: { id }, data: lido.dados }),
    db.matricula.deleteMany({ where: { turmaId: id, alunoId: { notIn: lido.alunoIds } } }),
    db.matricula.createMany({
      data: lido.alunoIds.map((alunoId) => ({ alunoId, turmaId: id })),
      skipDuplicates: true,
    }),
  ]);
  revalidatePath("/turmas");
  redirect("/turmas");
}

export async function excluirTurma(id: string): Promise<EstadoForm> {
  await exigirAdmin();
  await db.turma.delete({ where: { id } });
  revalidatePath("/turmas");
  redirect("/turmas");
}
