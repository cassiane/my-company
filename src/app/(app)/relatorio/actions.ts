"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { exigirFinanceiro } from "@/lib/sessao";
import { mesParaData } from "@/lib/datas";
import { carregarBase, consultaParaBusca, lerFiltro, montarRelatorio } from "./dados";

export type EstadoEnvio = { erro?: string; enviado?: boolean } | undefined;

/**
 * Envia ao professor o relatório da consulta atual. O relatório é montado de novo
 * no servidor e guardado como uma cópia fixa: mudanças depois não alteram o que foi enviado.
 */
export async function enviarRelatorio(consulta: string, _: EstadoEnvio): Promise<EstadoEnvio> {
  const usuario = await exigirFinanceiro();
  const filtro = lerFiltro(consultaParaBusca(consulta));
  if (!filtro.prof) return { erro: "Escolha um professor para enviar o relatório." };
  const { profissionais, turmas } = await carregarBase(filtro.selecionados);
  const { dados, erro } = await montarRelatorio(filtro, profissionais, turmas);
  if (erro || !dados) return { erro: erro ?? "Não foi possível montar o relatório." };
  await db.relatorioEnviado.create({
    data: {
      profissionalId: filtro.prof,
      periodo: dados.periodo,
      mesInicio: mesParaData(filtro.de)!,
      dados: dados as unknown as Prisma.InputJsonValue,
      enviadoPorId: usuario.usuarioId,
    },
  });
  revalidatePath("/relatorio");
  revalidatePath("/relatorios", "layout");
  return { enviado: true };
}

export async function excluirRelatorioEnviado(id: string): Promise<{ erro?: string }> {
  await exigirFinanceiro();
  await db.relatorioEnviado.deleteMany({ where: { id } });
  revalidatePath("/relatorios", "layout");
  redirect("/relatorios");
}
