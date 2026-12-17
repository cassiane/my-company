import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { db } from "@/lib/db";
import { formatarPercentual } from "@/lib/percentual";
import { formatarReais } from "@/lib/rateio";
import { exigirFinanceiro } from "@/lib/sessao";
import { Tabela } from "@/components/Tabela";
import { Cabecalho } from "@/components/ui";
import { BotaoPdf } from "./BotaoPdf";
import { FiltroRelatorioForm } from "./FiltroRelatorio";
import { lerFiltro, montarRelatorio, type Busca } from "./dados";

function Numero({ rotulo, valor, negativo }: { rotulo: string; valor: string; negativo?: boolean }) {
  return (
    <Grid size={{ xs: 12, sm: 4 }}>
      <Paper sx={{ p: 2, height: "100%" }}>
        <Typography variant="body2" color="text.secondary">{rotulo}</Typography>
        <Typography sx={{ fontSize: "1.5rem", fontWeight: 700, color: negativo ? "error.main" : undefined, overflowWrap: "anywhere" }}>{valor}</Typography>
      </Paper>
    </Grid>
  );
}

export default async function RelatorioPage({ searchParams }: { searchParams: Promise<Busca> }) {
  await exigirFinanceiro();
  const busca = await searchParams;
  const filtro = lerFiltro(busca);
  const profissionais = await db.profissional.findMany({
    where: { OR: [{ ativo: true }, { id: { in: filtro.selecionados } }] },
    orderBy: { nome: "asc" },
    select: { id: true, nome: true, funcao: true },
  });
  const turmasDb = await db.turma.findMany({
    orderBy: [{ ativa: "desc" }, { nome: "asc" }],
    select: { id: true, nome: true, ativa: true, profissionalId: true, horarios: { select: { instrutores: { select: { id: true } } } } },
  });
  // Professores de cada modalidade: o responsável e os instrutores das aulas.
  const turmas = turmasDb.map((t) => ({
    id: t.id,
    nome: t.nome,
    ativa: t.ativa,
    profissionalIds: [...new Set([...(t.profissionalId ? [t.profissionalId] : []), ...t.horarios.flatMap((h) => h.instrutores.map((i) => i.id))])],
  }));
  const gerado = Boolean(busca.de);
  const { dados, erro } = gerado ? await montarRelatorio(filtro, profissionais, turmas) : {};
  const r = dados?.resultado;

  return (
    <>
      <Cabecalho titulo="Relatório" />
      <FiltroRelatorioForm profissionais={profissionais} turmas={turmas} inicial={filtro} />

      {erro && <Alert severity="error" sx={{ mt: 2 }}>{erro}</Alert>}

      {dados && r && (
        <Stack spacing={3} sx={{ mt: 3 }}>
          <Cabecalho titulo={dados.professor ? `${dados.professor} · ${dados.periodo}` : dados.periodo}>
            <BotaoPdf dados={dados} />
          </Cabecalho>

          {dados.turmasEscolhidas && (
            <Alert severity="info" sx={{ mt: "8px !important" }}>
              Modalidades no relatório: {dados.turmasEscolhidas.join(", ")}.
              {dados.professor ? " Relatório do professor: só as entradas das modalidades dele(a), sem as saídas gerais." : " As saídas são despesas gerais e aparecem completas."}
            </Alert>
          )}

          <Grid container spacing={2} sx={{ mt: "0 !important" }}>
            <Numero rotulo="Total de entradas" valor={formatarReais(r.totalEntradasCentavos)} />
            {!dados.professor && <Numero rotulo="Total de saídas" valor={formatarReais(r.totalSaidasCentavos)} />}
            {!dados.professor && (
              <Numero rotulo="Saldo escola" valor={formatarReais(dados.saldoEscolaCentavos)} negativo={dados.saldoEscolaCentavos < 0} />
            )}
          </Grid>

          {dados.rateio && (
            <div>
              <Typography variant="h3" component="h3" sx={{ mb: 1 }}>
                Rateio <Typography component="span" variant="body2" color="text.secondary">(percentual de cada professor sobre o total das modalidades dele; o resto fica com a Escola)</Typography>
              </Typography>
              <Tabela
                colunas={[{ titulo: "Professor / Escola" }, { titulo: "%", direita: true }, { titulo: "Valor", direita: true }]}
                vazio=""
                linhas={[
                  ...dados.rateio.linhas.map((l) => [
                    <Box key="n" sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 600 }}>
                        {l.nome}{" "}
                        <Box component="span" sx={{ fontWeight: 400, color: "text.secondary", whiteSpace: "nowrap" }}>
                          · total {formatarReais(l.baseCentavos)}
                        </Box>
                      </Typography>
                      {l.modalidades.length === 0 ? (
                        <Typography variant="caption" color="text.secondary">Nenhuma entrada nas modalidades deste professor.</Typography>
                      ) : (
                        l.modalidades.map((m) => (
                          <Typography key={m.nome} variant="caption" color="text.secondary" component="div" sx={{ pl: 1 }}>
                            {m.nome}: {formatarReais(m.valorCentavos)}
                          </Typography>
                        ))
                      )}
                    </Box>,
                    formatarPercentual(l.percentual),
                    formatarReais(l.valorCentavos),
                  ]),
                  [
                    <Typography key="e" sx={{ fontWeight: 600 }}>Escola</Typography>,
                    formatarPercentual(dados.rateio.escolaPercentual),
                    formatarReais(dados.rateio.escolaCentavos),
                  ],
                ]}
                rodape={["Total de entradas", "", formatarReais(dados.rateio.totalCentavos)]}
              />
            </div>
          )}

          <div>
            <Typography variant="h3" component="h3" sx={{ mb: 1 }}>Entradas por modalidade</Typography>
            <Tabela
              colunas={[{ titulo: "Modalidade" }, { titulo: "Entradas", direita: true }, { titulo: "Valor", direita: true }]}
              vazio="Nenhuma mensalidade no período."
              linhas={dados.porTurma.map((t) => [t.turma, String(t.quantidade), formatarReais(t.valorCentavos)])}
              rodape={["Total", String(dados.entradas.length), formatarReais(r.totalEntradasCentavos)]}
            />
          </div>

          <div>
            <Typography variant="h3" component="h3" sx={{ mb: 1 }}>Entradas ({dados.entradas.length})</Typography>
            <Tabela
              colunas={[{ titulo: "Aluno / entrada" }, { titulo: "Modalidade", esconderNoCelular: true }, { titulo: "Mês ref." }, { titulo: "Valor", direita: true }]}
              vazio="Nenhuma mensalidade no período."
              linhas={dados.entradas.map((e) => [e.aluno, e.turma, e.competencia, formatarReais(e.valorCentavos)])}
              rodape={["Total", "", "", formatarReais(r.totalEntradasCentavos)]}
            />
          </div>

          {!dados.professor && <div>
            <Typography variant="h3" component="h3" sx={{ mb: 1 }}>Saídas ({dados.saidas.length})</Typography>
            {dados.saidasPorCategoria.length > 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Por categoria: {dados.saidasPorCategoria.map((c) => `${c.categoria} ${formatarReais(c.valorCentavos)}`).join(" · ")}
              </Typography>
            )}
            <Tabela
              colunas={[{ titulo: "Data" }, { titulo: "Descrição" }, { titulo: "Categoria", esconderNoCelular: true }, { titulo: "Valor", direita: true }]}
              vazio="Nenhuma despesa no período."
              linhas={dados.saidas.map((s) => [s.data, s.descricao, s.categoria, formatarReais(s.valorCentavos)])}
              rodape={["Total", "", "", formatarReais(r.totalSaidasCentavos)]}
            />
          </div>}
        </Stack>
      )}
    </>
  );
}
