import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { BotaoExcluir } from "@/components/BotaoExcluir";
import { CompromissoCampos } from "../CompromissoCampos";
import { atualizarCompromisso, excluirCompromisso } from "../actions";

export default async function EditarCompromissoPage({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const compromisso = await db.compromisso.findFirst({ where: { id, usuarioId: usuario.usuarioId } });
  if (!compromisso) notFound();
  return (
    <>
      <Cabecalho titulo="Compromisso">
        <BotaoExcluir acao={excluirCompromisso.bind(null, id)} pergunta={`Excluir o compromisso "${compromisso.titulo}"?`} />
      </Cabecalho>
      <Cartao>
        <Formulario acao={atualizarCompromisso.bind(null, id)}>
          <CompromissoCampos compromisso={compromisso} />
        </Formulario>
      </Cartao>
    </>
  );
}
