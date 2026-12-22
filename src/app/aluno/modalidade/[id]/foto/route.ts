import { respostaFotoTurma } from "@/lib/fotoTurma";
import { exigirAluno } from "@/lib/sessao";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await exigirAluno();
  return respostaFotoTurma((await params).id, true);
}
