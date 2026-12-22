import "server-only";
import { db } from "@/lib/db";

/** Categorias já usadas nas modalidades, em ordem alfabética. */
export async function listarCategorias(): Promise<string[]> {
  const turmas = await db.turma.findMany({ where: { categoria: { not: null } }, distinct: ["categoria"], orderBy: { categoria: "asc" }, select: { categoria: true } });
  return turmas.map((t) => t.categoria!);
}
