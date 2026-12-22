import NextLink from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import EditCalendarOutlined from "@mui/icons-material/EditCalendarOutlined";
import PersonOutline from "@mui/icons-material/PersonOutlined";
import CheckCircleOutline from "@mui/icons-material/CheckCircleOutlined";
import AccessTime from "@mui/icons-material/AccessTime";
import EventNoteOutlined from "@mui/icons-material/EventNoteOutlined";
import { db } from "@/lib/db";
import { carregarOcupacao } from "@/lib/vagas";
import { exigirUsuario } from "@/lib/sessao";
import { veFinanceiro } from "@/lib/token";
import { pausarNaoRenovadas } from "@/lib/pausaMatriculas";
import { textoParaData } from "@/lib/datas";
import {
  DIAS_CURTOS,
  DIAS_SEMANA,
  aulasDoDia,
  chaveAula,
  corDaTurma,
  diaBr,
  diaDaSemana,
  hojeSP,
  lerDia,
  mesAno,
  semanaDe,
  somarDias,
} from "@/lib/agenda";
import { Cabecalho, Vazio } from "@/components/ui";
import { SeloBeta } from "@/components/SeloBeta";
import ArrastarSemana from "./ArrastarSemana";
import { FiltroProfessor } from "./FiltroProfessor";
import { NovaAula } from "./NovaAula";

type Modo = "dia" | "semana";

function link(dia: string, modo: Modo, prof: string) {
  const p = new URLSearchParams({ dia, modo });
  if (prof) p.set("prof", prof);
  return `/agenda?${p}`;
}

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ dia?: string; modo?: string; prof?: string }>;
}) {
  const usuario = await exigirUsuario();
  const equipe = veFinanceiro(usuario.papel);
  await pausarNaoRenovadas();
  const sp = await searchParams;
  const hoje = hojeSP();
  const dia = lerDia(sp.dia) ?? hoje;
  const modo: Modo = sp.modo === "semana" ? "semana" : "dia";
  const prof = sp.prof ?? "";
  const semana = semanaDe(dia);

  // Filtro por professor: vale o instrutor da aula; se a aula não tem instrutor, vale o professor da turma.
  const filtroProf =
    prof === "sem"
      ? { instrutores: { none: {} }, turma: { ativa: true, profissionalId: null } }
      : prof
        ? {
            turma: { ativa: true },
            OR: [{ instrutores: { some: { id: prof } } }, { instrutores: { none: {} }, turma: { profissionalId: prof } }],
          }
        : { turma: { ativa: true } };

  const [horarios, profissionais, turmasAtivas] = await Promise.all([
    db.horarioTurma.findMany({
      where: filtroProf,
      include: {
        instrutores: { select: { nome: true }, orderBy: { nome: "asc" } },
        turma: {
          select: {
            id: true,
            nome: true,
            capacidade: true,
            profissional: { select: { nome: true } },
          },
        },
      },
    }),
    db.profissional.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    db.turma.findMany({ where: { ativa: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true, profissionalId: true, capacidade: true } }),
  ]);

  const ocupados = await carregarOcupacao(db, [...new Set(horarios.map((h) => h.turmaId))], semana[0], semana[6]);
  const presencas = await db.presenca.findMany({
    where: {
      turmaId: { in: [...new Set(horarios.map((h) => h.turmaId))] },
      data: { gte: textoParaData(semana[0])!, lte: textoParaData(semana[6])! },
    },
    select: { turmaId: true, data: true, hora: true, presente: true, experimental: true },
  });
  const compromissos = await db.compromisso.findMany({
    where: { usuarioId: usuario.usuarioId, data: { gte: textoParaData(semana[0])!, lte: textoParaData(semana[6])! } },
    orderBy: [{ data: "asc" }, { horaInicio: "asc" }],
  });
  const compromissosDoDia = (d: string): Compromisso[] =>
    compromissos
      .filter((c) => c.data.toISOString().slice(0, 10) === d)
      .map((c) => ({ id: c.id, titulo: c.titulo, horaInicio: c.horaInicio, horaFim: c.horaFim, observacoes: c.observacoes }));

  const contagem = new Map<string, { presentes: number; experimentais: number }>();
  for (const p of presencas) {
    const k = chaveAula(p.turmaId, p.data.toISOString().slice(0, 10), p.hora);
    const c = contagem.get(k) ?? { presentes: 0, experimentais: 0 };
    if (p.experimental) c.experimentais++;
    if (p.presente) c.presentes++;
    contagem.set(k, c);
  }

  const aulas = (d: string) =>
    aulasDoDia(horarios, d).map((h) => {
      const c = contagem.get(chaveAula(h.turmaId, d, h.horaInicio)) ?? { presentes: 0, experimentais: 0 };
      return {
        ...h,
        dia: d,
        inscritos: ocupados(h.turmaId, d, h.horaInicio, h.id),
        presentes: c.presentes,
        experimentais: c.experimentais,
        vagasAula: h.vagas ?? h.turma.capacidade,
        professores: h.instrutores.length ? h.instrutores.map((i) => i.nome).join(" · ") : (h.turma.profissional?.nome ?? null),
      };
    });

  // As setas e o arraste da faixa dos dias trocam de semana (no modo dia e no modo semana).
  const semanaAnterior = link(somarDias(dia, -7), modo, prof);
  const semanaSeguinte = link(somarDias(dia, 7), modo, prof);

  return (
    <>
      <Cabecalho
        titulo={
          <Stack direction="row" spacing={1} component="span" sx={{ alignItems: "center" }}>
            <span>Agenda</span>
            <SeloBeta novidade="agenda" />
          </Stack>
        }
      >
        <Button component={NextLink} href={`/agenda/compromisso/novo?dia=${dia}`} variant="outlined" startIcon={<EventNoteOutlined />}>
          Compromisso
        </Button>
        {equipe && <NovaAula turmas={turmasAtivas} profissionais={profissionais} />}
        {equipe && (
          <Button component={NextLink} href="/agenda/horarios" variant="outlined" startIcon={<EditCalendarOutlined />}>
            Editar horários
          </Button>
        )}
      </Cabecalho>

      <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: 2 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, mb: 1.5 }}>
          <ToggleButtonGroup exclusive size="small" value={modo} color="primary">
            <ToggleButton value="semana" component={NextLink} href={link(dia, "semana", prof)} sx={{ px: 2.5 }}>Semana</ToggleButton>
            <ToggleButton value="dia" component={NextLink} href={link(dia, "dia", prof)} sx={{ px: 2.5 }}>Dia</ToggleButton>
          </ToggleButtonGroup>
          <FiltroProfessor profissionais={profissionais} valor={prof} />
        </Stack>

        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
          <IconButton component={NextLink} href={semanaAnterior} aria-label="Semana anterior">
            <ChevronLeft />
          </IconButton>
          <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>{mesAno(dia)}</Typography>
          <Stack direction="row" sx={{ alignItems: "center" }}>
            {dia !== hoje && (
              <Button size="small" component={NextLink} href={link(hoje, modo, prof)}>Hoje</Button>
            )}
            <IconButton component={NextLink} href={semanaSeguinte} aria-label="Próxima semana">
              <ChevronRight />
            </IconButton>
          </Stack>
        </Stack>

        <ArrastarSemana anterior={semanaAnterior} proxima={semanaSeguinte}>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.5, mt: 1 }}>
          {semana.map((d) => {
            const selecionado = modo === "dia" && d === dia;
            return (
              <Box
                key={d}
                component={NextLink}
                href={link(d, "dia", prof)}
                aria-current={selecionado ? "date" : undefined}
                sx={{
                  textAlign: "center",
                  py: 0.75,
                  borderRadius: 2,
                  textDecoration: "none",
                  color: selecionado ? "primary.contrastText" : "text.primary",
                  bgcolor: selecionado ? "primary.main" : "transparent",
                  "&:hover": { bgcolor: selecionado ? "primary.dark" : "action.hover" },
                }}
              >
                <Typography variant="caption" sx={{ display: "block", opacity: 0.8 }}>{DIAS_CURTOS[diaDaSemana(d)]}</Typography>
                <Typography sx={{ fontWeight: d === hoje ? 800 : 500, fontSize: "1.1rem", textDecoration: d === hoje && !selecionado ? "underline" : "none" }}>
                  {Number(d.slice(8))}
                </Typography>
              </Box>
            );
          })}
        </Box>
        </ArrastarSemana>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", textAlign: "center", mt: 0.5 }}>
          Arraste os dias para o lado para trocar de semana.
        </Typography>
      </Paper>

      {horarios.length === 0 ? (
        <Paper>
          <Vazio>
            Nenhum horário cadastrado{prof ? " para este professor" : ""}.
            {equipe && (
              <>
                {" "}Use <b>Nova aula</b> ou <NextLink href="/agenda/horarios">edite os horários das modalidades</NextLink> para montar a agenda.
              </>
            )}
          </Vazio>
        </Paper>
      ) : modo === "dia" ? (
        <ListaDoDia aulas={aulas(dia)} compromissos={compromissosDoDia(dia)} />
      ) : (
        <Stack spacing={2}>
          {semana.map((d) => (
            <Box key={d}>
              <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700, mb: 1 }}>
                {DIAS_SEMANA[diaDaSemana(d)]}, {diaBr(d).slice(0, 5)}
                {d === hoje && <Chip label="Hoje" size="small" color="primary" sx={{ ml: 1 }} />}
              </Typography>
              <ListaDoDia aulas={aulas(d)} compromissos={compromissosDoDia(d)} compacta />
            </Box>
          ))}
        </Stack>
      )}
    </>
  );
}

type Aula = {
  id: string;
  dia: string;
  horaInicio: string;
  horaFim: string | null;
  inscritos: number;
  presentes: number;
  experimentais: number;
  vagasAula: number | null;
  professores: string | null;
  turma: { id: string; nome: string; capacidade: number | null; profissional: { nome: string } | null };
};

type Compromisso = { id: string; titulo: string; horaInicio: string; horaFim: string; observacoes: string | null };

function ListaDoDia({ aulas, compromissos, compacta = false }: { aulas: Aula[]; compromissos: Compromisso[]; compacta?: boolean }) {
  const itens = [
    ...aulas.map((a) => ({ tipo: "aula" as const, hora: a.horaInicio, a })),
    ...compromissos.map((c) => ({ tipo: "compromisso" as const, hora: c.horaInicio, c })),
  ].sort((x, y) => x.hora.localeCompare(y.hora));
  if (itens.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ py: compacta ? 0.5 : 4, textAlign: compacta ? "left" : "center" }}>
        Nenhuma aula ou compromisso neste dia.
      </Typography>
    );
  }
  return (
    <Stack spacing={1.25}>
      {itens.map((item) => {
        if (item.tipo === "compromisso") {
          const c = item.c;
          return (
            <Stack key={c.id} direction="row" spacing={1.5} sx={{ alignItems: "stretch" }}>
              {!compacta && (
                <Typography variant="caption" color="text.secondary" sx={{ width: 32, pt: 1.5, flexShrink: 0 }}>
                  {c.horaInicio.slice(0, 2)}h
                </Typography>
              )}
              <Card variant="outlined" sx={{ flex: 1, minWidth: 0, borderLeft: 5, borderLeftColor: "grey.500", borderStyle: "dashed", bgcolor: "grey.50" }}>
                <CardActionArea component={NextLink} href={`/agenda/compromisso/${c.id}`} sx={{ p: 1.5 }}>
                  <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                        <EventNoteOutlined sx={{ fontSize: 18, color: "text.secondary" }} />
                        <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{c.titulo}</Typography>
                      </Stack>
                      <Typography variant="body2" color="text.secondary">Compromisso pessoal</Typography>
                      {c.observacoes && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, overflowWrap: "anywhere", whiteSpace: "pre-line" }}>
                          {c.observacoes}
                        </Typography>
                      )}
                    </Box>
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", color: "text.secondary", flexShrink: 0 }}>
                      <AccessTime sx={{ fontSize: 16 }} />
                      <Typography variant="body2">{c.horaInicio}–{c.horaFim}</Typography>
                    </Stack>
                  </Stack>
                </CardActionArea>
              </Card>
            </Stack>
          );
        }
        const a = item.a;
        const href = `/agenda/aula?${new URLSearchParams({ turma: a.turma.id, dia: a.dia, hora: a.horaInicio })}`;
        return (
          <Stack key={a.id} direction="row" spacing={1.5} sx={{ alignItems: "stretch" }}>
            {!compacta && (
              <Typography variant="caption" color="text.secondary" sx={{ width: 32, pt: 1.5, flexShrink: 0 }}>
                {a.horaInicio.slice(0, 2)}h
              </Typography>
            )}
            <Card variant="outlined" sx={{ flex: 1, minWidth: 0, borderLeft: 5, borderLeftColor: corDaTurma(a.turma.id) }}>
              <CardActionArea component={NextLink} href={href} sx={{ p: 1.5 }}>
                <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{a.turma.nome}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ textTransform: "uppercase", overflowWrap: "anywhere" }}>
                      {a.professores ?? "Sem professor"}
                    </Typography>
                  </Box>
                  <Stack spacing={0.75} sx={{ alignItems: "flex-end", flexShrink: 0 }}>
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", color: "text.secondary" }}>
                      <AccessTime sx={{ fontSize: 16 }} />
                      <Typography variant="body2">
                        {a.horaInicio}
                        {a.horaFim ? `–${a.horaFim}` : ""}
                      </Typography>
                    </Stack>
                    {a.experimentais > 0 && <Chip size="small" color="secondary" label={a.experimentais > 1 ? `${a.experimentais} experimentais` : "1 experimental"} />}
                    <Stack direction="row" spacing={0.5}>
                      {a.presentes > 0 && (
                        <Chip size="small" color="success" variant="outlined" icon={<CheckCircleOutline />} label={a.presentes} title="Presentes" />
                      )}
                      <Chip
                        size="small"
                        icon={<PersonOutline />}
                        label={a.vagasAula ? `${a.inscritos}/${a.vagasAula}` : a.inscritos}
                        title={a.vagasAula ? "Alunos / vagas" : "Alunos"}
                      />
                    </Stack>
                  </Stack>
                </Stack>
              </CardActionArea>
            </Card>
          </Stack>
        );
      })}
    </Stack>
  );
}
