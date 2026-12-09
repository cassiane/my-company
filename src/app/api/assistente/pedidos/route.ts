import { db } from "@/lib/db";
import { assistenteAutorizado, naoAutorizado } from "@/lib/assistente";
import { infoStatus } from "@/lib/suporte";

export const dynamic = "force-dynamic";

/**
 * Lista os pedidos de suporte para o assistente.
 * Por padrão só os abertos (fora "Em produção" e "Cancelado"); ?todos=1 traz todos.
 */
export async function GET(req: Request) {
  if (!(await assistenteAutorizado(req))) return naoAutorizado();
  const todos = new URL(req.url).searchParams.get("todos") === "1";
  const pedidos = await db.pedido.findMany({
    where: todos ? {} : { status: { notIn: ["EM_PRODUCAO", "CANCELADO"] } },
    orderBy: { numero: "asc" },
    include: {
      autor: { select: { nome: true, papel: true } },
      mensagens: { orderBy: { criadoEm: "asc" }, include: { autor: { select: { nome: true } } } },
    },
  });
  return Response.json({
    pedidos: pedidos.map((p) => ({
      id: p.id,
      numero: p.numero,
      tipo: p.tipo,
      titulo: p.titulo,
      descricao: p.descricao,
      etapa: p.status,
      etapaNome: infoStatus(p.status).nome,
      autor: p.autor.nome,
      papelAutor: p.autor.papel,
      criadoEm: p.criadoEm,
      atualizadoEm: p.atualizadoEm,
      mensagens: p.mensagens.map((m) => ({
        de: m.doAssistente ? "assistente" : m.autorId ? (m.autor?.nome ?? "usuário removido") : "sistema",
        texto: m.texto,
        criadoEm: m.criadoEm,
      })),
    })),
  });
}
