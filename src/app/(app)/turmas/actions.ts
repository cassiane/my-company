"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { reaisParaCentavos } from "@/lib/dinheiro";
import { marcado, texto, textoOuNulo, type EstadoForm } from "@/lib/form";
import { exigirAdmin, exigirFinanceiro } from "@/lib/sessao";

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
  } as const;
}

export async function criarTurma(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const lido = lerTurma(form, true);
  if ("erro" in lido) return { erro: lido.erro };
  await db.turma.create({ data: lido.dados });
  revalidatePath("/turmas");
  redirect("/turmas");
}

export async function atualizarTurma(id: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const lido = lerTurma(form, true);
  if ("erro" in lido) return { erro: lido.erro };
  await db.turma.update({ where: { id }, data: lido.dados });
  revalidatePath("/turmas");
  redirect("/turmas");
}

export async function excluirTurma(id: string): Promise<EstadoForm> {
  await exigirAdmin();
  await db.turma.delete({ where: { id } });
  revalidatePath("/turmas");
  redirect("/turmas");
}
