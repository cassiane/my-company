import { exigirFinanceiro } from "@/lib/sessao";
import { mesAtual, mesParaData } from "@/lib/datas";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { EntradaCampos } from "../EntradaCampos";
import { criarEntrada } from "../actions";
import { opcoesEntrada } from "../opcoes";

export default async function NovaEntradaPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  await exigirFinanceiro();
  const { mes } = await searchParams;
  const { alunos, turmas } = await opcoesEntrada();
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  return (
    <>
      <Cabecalho titulo="Nova mensalidade" />
      <Cartao>
        <Formulario acao={criarEntrada}>
          <EntradaCampos
            alunos={alunos}
            turmas={turmas}
            inicial={{
              alunoId: "",
              turmaId: "",
              competencia: mes && mesParaData(mes) ? mes : mesAtual(),
              dataPagamento: hoje,
              valor: "",
              formaPagamento: "PIX",
              observacoes: "",
            }}
          />
        </Formulario>
      </Cartao>
    </>
  );
}
