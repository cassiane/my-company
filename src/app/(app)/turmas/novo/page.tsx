import { db } from "@/lib/db";
import { exigirFinanceiro } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { TurmaCampos } from "../TurmaCampos";
import { criarTurma } from "../actions";

export default async function NovaTurmaPage() {
  await exigirFinanceiro();
  const profissionais = await db.profissional.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } });
  return (
    <>
      <Cabecalho titulo="Nova modalidade" />
      <Cartao>
        <Formulario acao={criarTurma}>
          <TurmaCampos profissionais={profissionais} mostrarValor />
        </Formulario>
      </Cartao>
    </>
  );
}
