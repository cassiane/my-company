import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { dataParaCampo, dataParaMes } from "@/lib/datas";
import { centavosParaCampo } from "@/lib/dinheiro";
import { exigirFinanceiro } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { BotaoExcluir } from "@/components/BotaoExcluir";
import { EntradaCampos } from "../EntradaCampos";
import { atualizarEntrada, excluirEntrada } from "../actions";
import { opcoesEntrada } from "../opcoes";

export default async function EditarEntradaPage({ params }: { params: Promise<{ id: string }> }) {
  await exigirFinanceiro();
  const { id } = await params;
  const entrada = await db.entrada.findUnique({ where: { id } });
  if (!entrada) notFound();
  const { alunos, turmas } = await opcoesEntrada(entrada.alunoId);
  return (
    <>
      <Cabecalho titulo="Editar mensalidade">
        <BotaoExcluir acao={excluirEntrada.bind(null, id)} pergunta="Excluir esta mensalidade?" />
      </Cabecalho>
      <Cartao>
        <Formulario acao={atualizarEntrada.bind(null, id)}>
          <EntradaCampos
            alunos={alunos}
            turmas={turmas}
            inicial={{
              alunoId: entrada.alunoId,
              turmaId: entrada.turmaId ?? "",
              competencia: dataParaMes(entrada.competencia),
              dataPagamento: dataParaCampo(entrada.dataPagamento),
              valor: centavosParaCampo(entrada.valorCentavos),
              formaPagamento: entrada.formaPagamento,
              observacoes: entrada.observacoes ?? "",
            }}
          />
        </Formulario>
      </Cartao>
    </>
  );
}
