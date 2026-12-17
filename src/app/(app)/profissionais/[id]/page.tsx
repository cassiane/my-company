import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { exigirFinanceiro } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { BotaoExcluir } from "@/components/BotaoExcluir";
import { ProfissionalCampos } from "../ProfissionalCampos";
import { atualizarProfissional, excluirProfissional } from "../actions";

export default async function EditarProfissionalPage({ params }: { params: Promise<{ id: string }> }) {
  await exigirFinanceiro();
  const { id } = await params;
  const profissional = await db.profissional.findUnique({ where: { id } });
  if (!profissional) notFound();
  return (
    <>
      <Cabecalho titulo={profissional.nome}>
        <BotaoExcluir acao={excluirProfissional.bind(null, id)} pergunta={`Excluir ${profissional.nome}? As modalidades dele(a) ficam sem responsável.`} />
      </Cabecalho>
      <Cartao>
        <Formulario acao={atualizarProfissional.bind(null, id)}>
          <ProfissionalCampos profissional={profissional} />
        </Formulario>
      </Cartao>
    </>
  );
}
