"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { dataParaMes, mesParaData } from "@/lib/datas";
import { reaisParaCentavos } from "@/lib/dinheiro";
import { texto, textoOuNulo, type EstadoForm } from "@/lib/form";
import { exigirFinanceiro } from "@/lib/sessao";

/** Entrada genérica (sem aluno): mensalidades só entram pelas Matrículas. */
function lerEntrada(form: FormData) {
  const titulo = texto(form, "titulo");
  if (!titulo) return { erro: "Informe o título da entrada." } as const;
  const competencia = mesParaData(texto(form, "competencia"));
  if (!competencia) return { erro: "Informe o mês de referência." } as const;
  const valorCentavos = reaisParaCentavos(texto(form, "valor"));
  if (!valorCentavos) return { erro: "Informe um valor maior que zero." } as const;
  return { dados: { titulo, competencia, valorCentavos, observacoes: textoOuNulo(form, "observacoes") } } as const;
}

export async function criarEntrada(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const lido = lerEntrada(form);
  if ("erro" in lido) return { erro: lido.erro };
  await db.entrada.create({ data: lido.dados });
  revalidatePath("/entradas");
  redirect(`/entradas?mes=${dataParaMes(lido.dados.competencia)}`);
}

export async function atualizarEntrada(id: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const atual = await db.entrada.findUnique({ where: { id }, select: { renovacaoId: true, presenca: { select: { id: true } } } });
  if (!atual) return { erro: "Entrada não encontrada." };
  if (atual.renovacaoId || atual.presenca) return { erro: "Esta entrada veio de uma matrícula ou aula experimental e não é editada aqui." };
  const lido = lerEntrada(form);
  if ("erro" in lido) return { erro: lido.erro };
  await db.entrada.update({ where: { id }, data: lido.dados });
  revalidatePath("/entradas");
  redirect(`/entradas?mes=${dataParaMes(lido.dados.competencia)}`);
}

export async function excluirEntrada(id: string): Promise<EstadoForm> {
  await exigirFinanceiro();
  const atual = await db.entrada.findUnique({ where: { id }, select: { renovacaoId: true } });
  if (atual?.renovacaoId) return { erro: "Mensalidade de matrícula: desfaça a renovação na tela Matrículas." };
  const entrada = await db.entrada.delete({ where: { id } });
  revalidatePath("/entradas");
  redirect(`/entradas?mes=${dataParaMes(entrada.competencia)}`);
}
