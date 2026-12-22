import { respostaFotoTurma } from "@/lib/fotoTurma";
import { exigirFinanceiro } from "@/lib/sessao";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await exigirFinanceiro();
  return respostaFotoTurma((await params).id, false);
}
