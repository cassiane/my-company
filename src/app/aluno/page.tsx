import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import EventAvailable from "@mui/icons-material/EventAvailable";
import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined";
import PersonOutlined from "@mui/icons-material/PersonOutlined";
import ScheduleOutlined from "@mui/icons-material/ScheduleOutlined";
import { DIAS_SEMANA, corDaTurma, diaBr, diaDaSemana } from "@/lib/agenda";
import { jaComecou } from "@/lib/areaAluno";
import { textoParaData } from "@/lib/datas";
import { db } from "@/lib/db";
import { enderecoFoto } from "@/lib/fotoTurma";
import { horariosVigentes } from "@/lib/horariosModalidade";
import { horariosDaModalidade, professoresDaModalidade, valorExperimental } from "@/lib/modalidades";
import { formatarReais } from "@/lib/rateio";
import { exigirAluno } from "@/lib/sessao";
import { SeloBeta } from "@/components/SeloBeta";
import { BotaoLink, Cabecalho, Vazio } from "@/components/ui";
import { AguardandoLiberacao } from "./AguardandoLiberacao";
import { BotaoAcao } from "./BotaoAcao";
import { cancelarExperimental } from "./actions";
import { agoraSP, semExperimental } from "./dados";

/** Tela inicial do aluno: todas as modalidades ativas da escola, com a foto de cada uma. */
export default async function InicioAlunoPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { alunos } = await exigirAluno();
  const { ok } = await searchParams;
  const agora = agoraSP();
  const hoje = agora.dia;
  const [marcadas, bloqueadas] = await Promise.all([
    db.presenca.findMany({
      where: { alunoId: { in: alunos.map((a) => a.id) }, agendadaEm: { not: null }, presente: null, data: { gte: textoParaData(hoje)! } },
      orderBy: [{ data: "asc" }, { hora: "asc" }],
      include: { turma: { select: { nome: true } }, aluno: { select: { nome: true } } },
    }),
    Promise.all(alunos.map((a) => semExperimental(a.id))),
  ]);
  const proximas = marcadas.filter((p) => !jaComecou({ dia: p.data.toISOString().slice(0, 10), hora: p.hora }, agora));
  const turmas = await db.turma.findMany({
    where: { ativa: true },
    orderBy: { nome: "asc" },
    select: {
      id: true,
      nome: true,
      descricao: true,
      diasHorario: true,
      mensalidadeCentavos: true,
      experimentalCentavos: true,
      profissional: { select: { nome: true } },
      horarios: { include: { instrutores: { select: { nome: true }, orderBy: { nome: "asc" } } } },
      foto: { select: { atualizadoEm: true } },
    },
  });

  return (
    <>
      <Cabecalho titulo={<>Nossas modalidades <SeloBeta novidade="inicioAluno" /></>}>
        {alunos.length > 0 && <BotaoLink href="/aluno/aulas" startIcon={<CalendarMonthOutlined />}>Minhas aulas</BotaoLink>}
      </Cabecalho>
      <Stack spacing={2}>
        {ok === "experimental" && <Alert severity="success">Aula experimental marcada. Esperamos você!</Alert>}
        {alunos.length === 0 && <AguardandoLiberacao />}
        {proximas.map((p) => {
          const dia = p.data.toISOString().slice(0, 10);
          return (
            <Paper key={p.id} sx={{ p: 2, borderLeft: 6, borderLeftColor: "secondary.main" }}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>Aula experimental de {p.turma.nome}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {alunos.length > 1 && `${p.aluno.nome} · `}{DIAS_SEMANA[diaDaSemana(dia)]}, {diaBr(dia).slice(0, 5)} às {p.hora} · {valorExperimental(p.valorCentavos)}
                  </Typography>
                </Box>
                <BotaoAcao
                  acao={cancelarExperimental.bind(null, p.id)}
                  color="error"
                  confirmar={{ titulo: "Desmarcar a aula experimental?", texto: `${p.turma.nome}, ${diaBr(dia).slice(0, 5)} às ${p.hora}. Você pode marcar outra data depois.`, botao: "Desmarcar" }}
                >
                  Desmarcar
                </BotaoAcao>
              </Stack>
            </Paper>
          );
        })}
        {turmas.length === 0 && <Paper><Vazio>Nenhuma modalidade cadastrada.</Vazio></Paper>}
        <Grid container spacing={2}>
          {turmas.map((t) => {
            const foto = enderecoFoto(`/aluno/modalidade/${t.id}/foto`, t.foto);
            const professores = professoresDaModalidade(t, hoje);
            const linhas = horariosDaModalidade(t, hoje);
            const podeExperimentar = horariosVigentes(t.horarios, hoje).length > 0 && (alunos.length === 0 || bloqueadas.some((b) => !b.has(t.id)));
            return (
              <Grid key={t.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                <Card variant="outlined" sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
                  {foto ? (
                    <Box component="img" src={foto} alt={`Foto de ${t.nome}`} loading="lazy" sx={{ display: "block", width: "100%", aspectRatio: "1", objectFit: "cover" }} />
                  ) : (
                    <Box aria-hidden sx={{ aspectRatio: { xs: "2", sm: "1" }, display: "grid", placeItems: "center", bgcolor: corDaTurma(t.id), color: "#fff", fontSize: "4rem", fontWeight: 700 }}>
                      {t.nome.trim().charAt(0).toUpperCase()}
                    </Box>
                  )}
                  <CardContent sx={{ flex: 1 }}>
                    <Typography variant="h6" component="h2" sx={{ overflowWrap: "anywhere" }}>{t.nome}</Typography>
                    {professores && <Detalhe icone={<PersonOutlined fontSize="small" />}>{professores}</Detalhe>}
                    {linhas.map((l) => <Detalhe key={l} icone={<ScheduleOutlined fontSize="small" />}>{l}</Detalhe>)}
                    {t.mensalidadeCentavos != null && <Detalhe icone={<PaymentsOutlined fontSize="small" />}>{formatarReais(t.mensalidadeCentavos)} por mês</Detalhe>}
                    {t.descricao && <Typography variant="body2" sx={{ mt: 1, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{t.descricao}</Typography>}
                  </CardContent>
                  {podeExperimentar && (
                    <Box sx={{ p: 2, pt: 0 }}>
                      <BotaoLink href={`/aluno/experimental/${t.id}`} fullWidth startIcon={<EventAvailable />}>Marcar aula experimental</BotaoLink>
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block", textAlign: "center", mt: 0.5 }}>{valorExperimental(t.experimentalCentavos)}</Typography>
                    </Box>
                  )}
                </Card>
              </Grid>
            );
          })}
        </Grid>
      </Stack>
    </>
  );
}

function Detalhe({ icone, children }: { icone: React.ReactNode; children: React.ReactNode }) {
  return (
    <Stack direction="row" spacing={0.75} sx={{ mt: 0.5, alignItems: "flex-start", color: "text.secondary" }}>
      {icone}
      <Typography variant="body2" sx={{ minWidth: 0, overflowWrap: "anywhere" }}>{children}</Typography>
    </Stack>
  );
}
