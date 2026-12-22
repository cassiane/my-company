import NextLink from "next/link";
import { notFound } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowBack from "@mui/icons-material/ArrowBack";
import CalendarTodayOutlined from "@mui/icons-material/CalendarTodayOutlined";
import AccessTime from "@mui/icons-material/AccessTime";
import { centavosParaCampo } from "@/lib/dinheiro";
import { db } from "@/lib/db";
import { frequentaHorario } from "@/lib/matriculas";
import { pausarNaoRenovadas } from "@/lib/pausaMatriculas";
import { AVISO_OUTRO_PROFESSOR } from "@/lib/chamada";
import { podeNaAula } from "@/lib/permissaoChamada";
import { exigirUsuario } from "@/lib/sessao";
import { textoParaData } from "@/lib/datas";
import { DIAS_SEMANA, aconteceNoDia, corDaTurma, diaBr, diaDaSemana, lerDia, lerHora, montarChamada } from "@/lib/agenda";
import { Chamada } from "./Chamada";
import { ObservacoesAula } from "./ObservacoesAula";
import { salvarObservacaoAula } from "../actions";

export default async function AulaPage({
  searchParams,
}: {
  searchParams: Promise<{ turma?: string; dia?: string; hora?: string }>;
}) {
  const usuario = await exigirUsuario();
  await pausarNaoRenovadas();
  const sp = await searchParams;
  const dia = lerDia(sp.dia);
  const hora = lerHora(sp.hora);
  if (!sp.turma || !dia || !hora) notFound();

  const turma = await db.turma.findUnique({
    where: { id: sp.turma },
    include: {
      profissional: { select: { nome: true } },
      alunos: { where: { situacao: "ATIVA", aluno: { ativo: true } }, include: { aluno: { select: { id: true, nome: true } }, horarios: { select: { horarioId: true } } } },
      horarios: {
        where: { diaSemana: diaDaSemana(dia), horaInicio: hora },
        include: { instrutores: { select: { nome: true }, orderBy: { nome: "asc" } } },
      },
    },
  });
  if (!turma) notFound();
  const podeChamada = await podeNaAula(usuario, turma.id, dia, hora);

  const [registros, todosAlunos, observacao, remarcaram] = await Promise.all([
    db.presenca.findMany({
      where: { turmaId: turma.id, data: textoParaData(dia)!, hora },
      include: { aluno: { select: { nome: true } } },
    }),
    podeChamada ? db.aluno.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }) : [],
    db.observacaoAula.findUnique({ where: { turmaId_data_hora: { turmaId: turma.id, data: textoParaData(dia)!, hora } } }),
    db.reposicao.findMany({ where: { turmaId: turma.id, data: textoParaData(dia)!, hora }, select: { alunoId: true } }),
  ]);

  const horario = turma.horarios.find((h) => aconteceNoDia(h, dia));
  const linhas = montarChamada(
    // Só quem frequenta este horário (aula extra, sem horário fixo: todos da modalidade).
    turma.alunos.filter((m) => !horario || frequentaHorario(m.horarios, horario.id)).map((m) => m.aluno),
    registros.map((r) => ({ alunoId: r.alunoId, nome: r.aluno.nome, presente: r.presente, avulso: r.avulso, experimental: r.experimental, particular: r.particular, valorCentavos: r.valorCentavos ?? (r.agendadaEm ? turma.experimentalCentavos : null), agendada: !!r.agendadaEm, checkin: !!r.checkinEm, reposicao: !!r.reposicaoId })),
    new Set(remarcaram.map((r) => r.alunoId)),
  );
  const horaFim = horario?.horaFim;
  const professores = horario?.instrutores.length ? horario.instrutores.map((i) => i.nome).join(" · ") : turma.profissional?.nome;

  return (
    <>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 2 }}>
        <IconButton component={NextLink} href={`/agenda?dia=${dia}`} aria-label="Voltar para a agenda" sx={{ bgcolor: "action.hover" }}>
          <ArrowBack />
        </IconButton>
        <Typography variant="h1" component="h1">Chamada</Typography>
      </Stack>

      <Paper sx={{ p: { xs: 2, sm: 3 }, mb: 2, borderLeft: 6, borderLeftColor: corDaTurma(turma.id) }}>
        <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1, mb: 1.5 }} useFlexGap>
          <Chip variant="outlined" icon={<CalendarTodayOutlined />} label={`${DIAS_SEMANA[diaDaSemana(dia)]}, ${diaBr(dia)}`} />
          <Chip variant="outlined" icon={<AccessTime />} label={horaFim ? `${hora}–${horaFim}` : hora} />
        </Stack>
        <Typography variant="h5" component="h2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{turma.nome}</Typography>
        <Typography color="text.secondary" sx={{ textTransform: "uppercase" }}>
          {professores ?? "Sem professor"}
        </Typography>
        {!horario && (
          <Typography variant="body2" color="warning.main" sx={{ mt: 1 }}>
            Esta modalidade não tem aula fixa neste dia e hora (aula extra).
          </Typography>
        )}
      </Paper>

      {!podeChamada && (
        <Alert severity="info" sx={{ mb: 2 }}>{AVISO_OUTRO_PROFESSOR} Você pode consultar a lista.</Alert>
      )}

      <Box>
        <Chamada
          somenteLeitura={!podeChamada}
          valorExperimental={centavosParaCampo(turma.experimentalCentavos)}
          turmaId={turma.id}
          dia={dia}
          hora={hora}
          capacidade={horario?.vagas ?? turma.capacidade}
          linhas={linhas}
          alunos={todosAlunos}
        />
        <ObservacoesAula acao={salvarObservacaoAula.bind(null, turma.id, dia, hora)} texto={observacao?.texto ?? ""} somenteLeitura={!podeChamada} />
      </Box>
    </>
  );
}
