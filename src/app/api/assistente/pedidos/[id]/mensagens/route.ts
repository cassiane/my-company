import { db } from "@/lib/db";
import { assistenteAutorizado, naoAutorizado } from "@/lib/assistente";
import { LIMITE_MENSAGEM } from "@/lib/suporte";

/** O assistente responde no chat do pedido. Corpo: { "texto": "..." } */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await assistenteAutorizado(req))) return naoAutorizado();
  const { id } = await params;
  const corpo = (await req.json().catch(() => null)) as { texto?: unknown } | null;
  const texto = typeof corpo?.texto === "string" ? corpo.texto.trim() : "";
  if (!texto || texto.length > LIMITE_MENSAGEM) {
    return Response.json({ erro: `Envie "texto" com 1 a ${LIMITE_MENSAGEM} letras.` }, { status: 400 });
  }
  const pedido = await db.pedido.findUnique({ where: { id }, select: { id: true } });
  if (!pedido) return Response.json({ erro: "Pedido não encontrado." }, { status: 404 });
  const mensagem = await db.mensagemPedido.create({ data: { pedidoId: id, texto, doAssistente: true } });
  await db.pedido.update({ where: { id }, data: { atualizadoEm: new Date() } });
  return Response.json({ ok: true, id: mensagem.id }, { status: 201 });
}
