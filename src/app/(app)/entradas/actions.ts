"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { dataParaMes, mesParaData, textoParaData } from "@/lib/datas";
import { reaisParaCentavos } from "@/lib/dinheiro";
import { texto, textoOuNulo, type EstadoForm } from "@/lib/form";
import { lerFormaPagamento } from "@/lib/pagamento";
import { exigirFinanceiro } from "@/lib/sessao";

function lerEntrada(form: FormData) {
  const alunoId = texto(form, "alunoId");
  if (!alunoId) return { erro: "Escolha o aluno." } as const;
  const competencia = mesParaData(texto(form, "competencia"));
  if (!competencia) return { erro: "Informe o mês de referência." } as const;
  const dataPagamento = textoParaData(texto(form, "dataPagamento"));
  if (!dataPagamento) return { erro: "Informe a data do pagamento." } as const;
  const valorCentavos = reaisParaCentavos(texto(form, "valor"));
  if (!valorCentavos) return { erro: "Informe um valor maior que zero." } as const;
  const formaPagamento = lerFormaPagamento(texto(form, "formaPagamento"));
  if (!formaPagamento) return { erro: "Escolha a forma de pagamento." } as const;
  return {
    dados: {
      alunoId,
      turmaId: textoOuNulo(form, "turmaId"),
      competencia,
      dataPagamento,
      valorCentavos,
      formaPagamento,
      observacoes: textoOuNulo(form, "observacoes"),
    },
  } as const;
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
  const lido = lerEntrada(form);
  if ("erro" in lido) return { erro: lido.erro };
  await db.entrada.update({ where: { id }, data: lido.dados });
  revalidatePath("/entradas");
  redirect(`/entradas?mes=${dataParaMes(lido.dados.competencia)}`);
}

export async function excluirEntrada(id: string): Promise<EstadoForm> {
  await exigirFinanceiro();
  const entrada = await db.entrada.delete({ where: { id } });
  revalidatePath("/entradas");
  redirect(`/entradas?mes=${dataParaMes(entrada.competencia)}`);
}
