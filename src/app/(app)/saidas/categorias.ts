import { db } from "@/lib/db";

/** Categorias já usadas, para sugerir no campo. */
export async function categoriasUsadas(): Promise<string[]> {
  const linhas = await db.saida.findMany({
    where: { categoria: { not: null } },
    distinct: ["categoria"],
    select: { categoria: true },
    orderBy: { categoria: "asc" },
  });
  return linhas.map((l) => l.categoria!).filter(Boolean);
}
