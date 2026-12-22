"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { texto, type EstadoForm } from "@/lib/form";
import { exigirFinanceiro } from "@/lib/sessao";

async function decidir(id: string, data: { status: "ACEITO" } | { status: "RECUSADO"; motivoRecusa: string }): Promise<EstadoForm> {
  const { count } = await db.comprovanteAluno.updateMany({ where: { id, status: "ENVIADO" }, data });
  revalidatePath("/matriculas", "layout");
  return count === 0 ? { erro: "Este comprovante já foi conferido." } : undefined;
}

/** Marca como conferido sem lançar renovação (ex.: o mês já tinha sido renovado). */
export async function marcarConferido(id: string): Promise<EstadoForm> {
  await exigirFinanceiro();
  return decidir(id, { status: "ACEITO" });
}

export async function recusarComprovante(id: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirFinanceiro();
  const motivoRecusa = texto(form, "motivo").slice(0, 300);
  if (!motivoRecusa) return { erro: "Escreva o motivo: o aluno vai ver." };
  return decidir(id, { status: "RECUSADO", motivoRecusa });
}
