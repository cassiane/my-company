"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { dataParaMes, textoParaData } from "@/lib/datas";
import { reaisParaCentavos } from "@/lib/dinheiro";
import { texto, textoOuNulo, type EstadoForm } from "@/lib/form";
import { lerFormaPagamento } from "@/lib/pagamento";
import { exigirFinanceiro } from "@/lib/sessao";

function lerSaida(form: FormData) {
  const descricao = texto(form, "descricao");
  if (!descricao) return { erro: "Informe a descrição da despesa." } as const;
  const data = textoParaData(texto(form, "data"));
  if (!data) return { erro: "Informe a data da despesa." } as const;
  const valorCentavos = reaisParaCentavos(texto(form, "valor"));
  if (!valorCentavos) return { erro: "Informe um valor maior que zero." } as const;
  const formaPagamento = lerFormaPagamento(texto(form, "formaPagamento"));
  if (!formaPagamento) return { erro: "Escolha a forma de pagamento." } as const;
  return {
    dados: {
      descricao,
      categoria: textoOuNulo(form, "categoria"),
      data,
      valorCentavos,
      formaPagamento,
      observacoes: textoOuNulo(form, "observacoes"),
    },
  } as const;
}

export async function criarSaida(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const lido = lerSaida(form);
  if ("erro" in lido) return { erro: lido.erro };
  await db.saida.create({ data: lido.dados });
  revalidatePath("/saidas");
  redirect(`/saidas?mes=${dataParaMes(lido.dados.data)}`);
}

export async function atualizarSaida(id: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const lido = lerSaida(form);
  if ("erro" in lido) return { erro: lido.erro };
  await db.saida.update({ where: { id }, data: lido.dados });
  revalidatePath("/saidas");
  redirect(`/saidas?mes=${dataParaMes(lido.dados.data)}`);
}

export async function excluirSaida(id: string): Promise<EstadoForm> {
  await exigirFinanceiro();
  const saida = await db.saida.delete({ where: { id } });
  revalidatePath("/saidas");
  redirect(`/saidas?mes=${dataParaMes(saida.data)}`);
}
