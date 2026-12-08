import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { exigirFinanceiro } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { BotaoExcluir } from "@/components/BotaoExcluir";
import { SaidaCampos } from "../SaidaCampos";
import { atualizarSaida, excluirSaida } from "../actions";
import { categoriasUsadas } from "../categorias";

export default async function EditarSaidaPage({ params }: { params: Promise<{ id: string }> }) {
  await exigirFinanceiro();
  const { id } = await params;
  const saida = await db.saida.findUnique({ where: { id } });
  if (!saida) notFound();
  return (
    <>
      <Cabecalho titulo="Editar despesa">
        <BotaoExcluir acao={excluirSaida.bind(null, id)} pergunta={`Excluir a despesa "${saida.descricao}"?`} />
      </Cabecalho>
      <Cartao>
        <Formulario acao={atualizarSaida.bind(null, id)}>
          <SaidaCampos saida={saida} categorias={await categoriasUsadas()} />
        </Formulario>
      </Cartao>
    </>
  );
}
