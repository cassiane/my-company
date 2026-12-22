import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import { db } from "@/lib/db";
import { exigirFinanceiro } from "@/lib/sessao";
import { Cabecalho } from "@/components/ui";
import { FiltroRelatorioForm } from "./FiltroRelatorio";
import { EnviarRelatorio } from "./EnviarRelatorio";
import { RelatorioConteudo } from "./RelatorioConteudo";
import { enviarRelatorio } from "./actions";
import { carregarBase, lerFiltro, montarRelatorio, type Busca } from "./dados";

export default async function RelatorioPage({ searchParams }: { searchParams: Promise<Busca> }) {
  await exigirFinanceiro();
  const busca = await searchParams;
  const filtro = lerFiltro(busca);
  const { profissionais, turmas } = await carregarBase(filtro.selecionados);
  const gerado = Boolean(busca.de);
  const { dados, erro } = gerado ? await montarRelatorio(filtro, profissionais, turmas) : {};
  const r = dados?.resultado;
  // Consulta atual (para enviar ao professor exatamente o relatório que está na tela).
  const consulta = new URLSearchParams(
    Object.entries(busca).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, x]) : v ? [[k, v]] : [])),
  ).toString();
  const enviados =
    dados?.professor && filtro.prof
      ? await db.relatorioEnviado.findMany({
          where: { profissionalId: filtro.prof, periodo: dados.periodo },
          orderBy: { criadoEm: "desc" },
          select: { criadoEm: true },
        })
      : [];

  return (
    <>
      <Cabecalho titulo="Relatório" />
      <FiltroRelatorioForm profissionais={profissionais} turmas={turmas} inicial={filtro} />

      {erro && <Alert severity="error" sx={{ mt: 2 }}>{erro}</Alert>}

      {dados && r && (
        <Box sx={{ mt: 3 }}>
          <RelatorioConteudo
            dados={dados}
            acoes={dados.professor && filtro.prof ? (
              <EnviarRelatorio acao={enviarRelatorio.bind(null, consulta)} enviados={enviados} />
            ) : undefined}
          />
        </Box>
      )}
    </>
  );
}
