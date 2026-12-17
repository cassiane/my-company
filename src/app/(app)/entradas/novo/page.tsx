import { exigirFinanceiro } from "@/lib/sessao";
import { mesAtual, mesParaData } from "@/lib/datas";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { EntradaCampos } from "../EntradaCampos";
import { criarEntrada } from "../actions";

export default async function NovaEntradaPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  await exigirFinanceiro();
  const { mes } = await searchParams;
  return (
    <>
      <Cabecalho titulo="Nova entrada" />
      <Cartao>
        <Formulario acao={criarEntrada}>
          <EntradaCampos inicial={{ titulo: "", competencia: mes && mesParaData(mes) ? mes : mesAtual(), valor: "", observacoes: "" }} />
        </Formulario>
      </Cartao>
    </>
  );
}
