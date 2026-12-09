"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { texto, type EstadoForm } from "@/lib/form";
import { exigirAdmin, exigirUsuario } from "@/lib/sessao";
import { LIMITE_MENSAGEM, infoStatus, lerStatus, lerTipo, podeVerPedido } from "@/lib/suporte";

export type EstadoMensagem = { erro?: string; enviadas?: number } | undefined;

export async function criarPedido(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const usuario = await exigirUsuario();
  const tipo = lerTipo(texto(form, "tipo"));
  const titulo = texto(form, "titulo");
  const descricao = texto(form, "descricao");
  if (!tipo) return { erro: "Escolha se é uma correção ou uma melhoria." };
  if (!titulo) return { erro: "Dê um título curto para o pedido." };
  if (titulo.length > 120) return { erro: "O título pode ter no máximo 120 letras." };
  if (!descricao) return { erro: "Conte com detalhes o que você precisa." };
  if (descricao.length > LIMITE_MENSAGEM) return { erro: `A descrição pode ter no máximo ${LIMITE_MENSAGEM} letras.` };

  const pedido = await db.pedido.create({
    data: {
      tipo,
      titulo,
      descricao,
      autorId: usuario.usuarioId,
      mensagens: {
        create: {
          texto: "Pedido recebido! Vamos ler e responder por aqui. Você pode mandar mais detalhes nesta conversa a qualquer momento.",
        },
      },
    },
  });
  revalidatePath("/suporte");
  redirect(`/suporte/${pedido.id}`);
}

export async function enviarMensagem(pedidoId: string, estado: EstadoMensagem, form: FormData): Promise<EstadoMensagem> {
  const usuario = await exigirUsuario();
  const pedido = await db.pedido.findUnique({ where: { id: pedidoId }, select: { autorId: true } });
  if (!pedido || !podeVerPedido(usuario, pedido)) notFound();
  const mensagem = texto(form, "texto");
  if (!mensagem) return { erro: "Escreva uma mensagem.", enviadas: estado?.enviadas };
  if (mensagem.length > LIMITE_MENSAGEM) {
    return { erro: `A mensagem pode ter no máximo ${LIMITE_MENSAGEM} letras.`, enviadas: estado?.enviadas };
  }
  await db.$transaction([
    db.mensagemPedido.create({ data: { pedidoId, autorId: usuario.usuarioId, texto: mensagem } }),
    db.pedido.update({ where: { id: pedidoId }, data: { atualizadoEm: new Date() } }),
  ]);
  revalidatePath(`/suporte/${pedidoId}`);
  return { enviadas: (estado?.enviadas ?? 0) + 1 };
}

export async function mudarStatus(pedidoId: string, _: EstadoForm, form: FormData): Promise<EstadoForm> {
  const admin = await exigirAdmin();
  const status = lerStatus(texto(form, "status"));
  if (!status) return { erro: "Escolha uma etapa." };
  const pedido = await db.pedido.findUnique({ where: { id: pedidoId }, select: { status: true } });
  if (!pedido) notFound();
  if (pedido.status !== status) {
    await db.pedido.update({
      where: { id: pedidoId },
      data: {
        status,
        mensagens: { create: { texto: `${admin.nome} moveu o pedido para "${infoStatus(status).nome}".` } },
      },
    });
  }
  revalidatePath(`/suporte/${pedidoId}`);
  revalidatePath("/suporte");
  revalidatePath("/suporte/quadro");
  return undefined;
}
