import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { veFinanceiro } from "@/lib/token";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { TurmaCampos } from "../TurmaCampos";
import { criarTurma } from "../actions";

export default async function NovaTurmaPage() {
  const usuario = await exigirUsuario();
  const [profissionais, alunos] = await Promise.all([
    db.profissional.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    db.aluno.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
  ]);
  return (
    <>
      <Cabecalho titulo="Nova modalidade" />
      <Cartao>
        <Formulario acao={criarTurma}>
          <TurmaCampos profissionais={profissionais} alunos={alunos} mostrarValor={veFinanceiro(usuario.papel)} />
        </Formulario>
      </Cartao>
    </>
  );
}
