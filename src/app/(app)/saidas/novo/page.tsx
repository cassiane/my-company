import { exigirFinanceiro } from "@/lib/sessao";
import { mesAtual } from "@/lib/datas";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { SaidaCampos } from "../SaidaCampos";
import { criarSaida } from "../actions";
import { categoriasUsadas } from "../categorias";

export default async function NovaSaidaPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  await exigirFinanceiro();
  const { mes } = await searchParams;
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  // Se o filtro está em outro mês, sugere o dia 1 desse mês.
  const dataInicial = mes && mes !== mesAtual() && /^\d{4}-\d{2}$/.test(mes) ? `${mes}-01` : hoje;
  return (
    <>
      <Cabecalho titulo="Nova despesa" />
      <Cartao>
        <Formulario acao={criarSaida}>
          <SaidaCampos categorias={await categoriasUsadas()} dataInicial={dataInicial} />
        </Formulario>
      </Cartao>
    </>
  );
}
