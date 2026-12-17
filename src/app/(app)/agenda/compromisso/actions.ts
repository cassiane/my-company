"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { texto, textoOuNulo, type EstadoForm } from "@/lib/form";
import { exigirUsuario } from "@/lib/sessao";
import { textoParaData } from "@/lib/datas";
import { lerDia, lerHora } from "@/lib/agenda";

/** Compromissos pessoais: cada usuário cria, vê e altera só os próprios. */

function lerCompromisso(form: FormData) {
  const titulo = texto(form, "titulo");
  const dia = lerDia(texto(form, "data"));
  const horaInicio = lerHora(texto(form, "horaInicio"));
  const horaFim = lerHora(texto(form, "horaFim"));
  if (!titulo) return { erro: "Informe o título do compromisso." } as const;
  if (!dia) return { erro: "Informe o dia." } as const;
  if (!horaInicio) return { erro: "Informe a hora inicial (ex.: 09:00)." } as const;
  if (!horaFim) return { erro: "Informe a hora final (ex.: 10:00)." } as const;
  if (horaFim <= horaInicio) return { erro: "A hora final precisa ser depois da inicial." } as const;
  return {
    dia,
    dados: { titulo, data: textoParaData(dia)!, horaInicio, horaFim, observacoes: textoOuNulo(form, "observacoes") },
  } as const;
}

export async function criarCompromisso(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const usuario = await exigirUsuario();
  const lido = lerCompromisso(form);
  if ("erro" in lido) return { erro: lido.erro };
  await db.compromisso.create({ data: { ...lido.dados, usuarioId: usuario.usuarioId } });
  revalidatePath("/agenda", "layout");
  redirect(`/agenda?dia=${lido.dia}`);
}

export async function atualizarCompromisso(id: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  const usuario = await exigirUsuario();
  const lido = lerCompromisso(form);
  if ("erro" in lido) return { erro: lido.erro };
  const { count } = await db.compromisso.updateMany({ where: { id, usuarioId: usuario.usuarioId }, data: lido.dados });
  if (count === 0) return { erro: "Compromisso não encontrado." };
  revalidatePath("/agenda", "layout");
  redirect(`/agenda?dia=${lido.dia}`);
}

export async function excluirCompromisso(id: string): Promise<EstadoForm> {
  const usuario = await exigirUsuario();
  const c = await db.compromisso.findFirst({ where: { id, usuarioId: usuario.usuarioId } });
  if (!c) return { erro: "Compromisso não encontrado." };
  await db.compromisso.delete({ where: { id } });
  revalidatePath("/agenda", "layout");
  redirect(`/agenda?dia=${c.data.toISOString().slice(0, 10)}`);
}
