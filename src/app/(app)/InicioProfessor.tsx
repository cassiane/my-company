import NextLink from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckCircleOutline from "@mui/icons-material/CheckCircleOutlined";
import EventNoteOutlined from "@mui/icons-material/EventNoteOutlined";
import { db } from "@/lib/db";
import { DIAS_SEMANA, aulasDoDia, chaveAula, corDaTurma, diaBr, diaDaSemana, hojeSP } from "@/lib/agenda";
import { formatarMes, inicioDoMesSeguinte, mesParaData, textoParaData } from "@/lib/datas";
import { parteDoProfessor, percentualDoMes, percentualDoRelatorio, preverMensalidades, somarMeses } from "@/lib/painelProfessor";
import { pausarNaoRenovadas } from "@/lib/pausaMatriculas";
import { itemMensalidade, matriculaComPreco, mensalidadeDoAluno } from "@/lib/mensalidade";
import { formatarReais } from "@/lib/rateio";
import type { DadosSessao } from "@/lib/token";
import { carregarOcupacao } from "@/lib/vagas";
import { SeloBeta } from "@/components/SeloBeta";
import { BotaoLink } from "@/components/ui";

/** Página inicial do professor: as aulas de hoje e os valores das modalidades dele (e só dele). */
export async function InicioProfessor({ usuario }: { usuario: DadosSessao }) {
  await pausarNaoRenovadas();
  const hoje = hojeSP();
  const eu = await db.usuario.findUnique({ where: { id: usuario.usuarioId }, select: { profissionalId: true } });
  const profissionalId = eu?.profissionalId ?? null;

  return (
    <>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 2 }}>
        <Typography variant="h1" component="h1" sx={{ overflowWrap: "anywhere" }}>Olá, {usuario.nome.split(" ")[0]}</Typography>
        <SeloBeta novidade="inicioProfessor" />
      </Stack>
      {!profissionalId && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Seu acesso ainda não está ligado ao seu cadastro de professor, por isso suas aulas e valores não aparecem aqui. Peça à
          administração para fazer essa ligação em Acessos.
        </Alert>
      )}
      <Hoje usuarioId={usuario.usuarioId} profissionalId={profissionalId} hoje={hoje} />
      {profissionalId && <Valores profissionalId={profissionalId} mes={hoje.slice(0, 7)} />}
    </>
  );
}

async function Hoje({ usuarioId, profissionalId, hoje }: { usuarioId: string; profissionalId: string | null; hoje: string }) {
  const data = textoParaData(hoje)!;
  const [horarios, compromissos] = await Promise.all([
    // Vale o instrutor da aula; sem instrutor, o professor da modalidade.
    profissionalId
      ? db.horarioTurma.findMany({
          where: {
            diaSemana: diaDaSemana(hoje),
            turma: { ativa: true },
            OR: [{ instrutores: { some: { id: profissionalId } } }, { instrutores: { none: {} }, turma: { profissionalId } }],
          },
          include: { turma: { select: { nome: true, capacidade: true } } },
        })
      : [],
    db.compromisso.findMany({ where: { usuarioId, data }, orderBy: { horaInicio: "asc" } }),
  ]);
  const aulas = aulasDoDia(horarios, hoje);
  const turmaIds = [...new Set(aulas.map((a) => a.turmaId))];
  const [ocupados, marcadas] = await Promise.all([
    carregarOcupacao(db, turmaIds, hoje, hoje),
    db.presenca.findMany({
      where: { turmaId: { in: turmaIds }, data, presente: { not: null } },
      select: { turmaId: true, hora: true },
    }),
  ]);
  const comChamada = new Set(marcadas.map((p) => chaveAula(p.turmaId, hoje, p.hora)));

  const itens = [
    ...aulas.map((a) => {
      const alunos = ocupados(a.turmaId, hoje, a.horaInicio, a.id);
      const vagas = a.vagas ?? a.turma.capacidade;
      return {
        id: a.id,
        hora: a.horaInicio,
        horaFim: a.horaFim,
        titulo: a.turma.nome,
        detalhe: vagas ? `${alunos}/${vagas} alunos` : `${alunos} ${alunos === 1 ? "aluno" : "alunos"}`,
        href: `/agenda/aula?${new URLSearchParams({ turma: a.turmaId, dia: hoje, hora: a.horaInicio })}`,
        cor: corDaTurma(a.turmaId),
        aula: true,
        feita: comChamada.has(chaveAula(a.turmaId, hoje, a.horaInicio)),
      };
    }),
    ...compromissos.map((c) => ({
      id: c.id,
      hora: c.horaInicio,
      horaFim: c.horaFim as string | null,
      titulo: c.titulo,
      detalhe: "Compromisso pessoal",
      href: `/agenda/compromisso/${c.id}`,
      cor: "grey.500",
      aula: false,
      feita: false,
    })),
  ].sort((x, y) => x.hora.localeCompare(y.hora));

  return (
    <Paper component="section" sx={{ p: { xs: 2, sm: 3 }, mb: 3 }}>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1, mb: 1.5 }}>
        <Box>
          <Typography variant="h2" component="h2">Hoje</Typography>
          <Typography variant="body2" color="text.secondary">{DIAS_SEMANA[diaDaSemana(hoje)]}, {diaBr(hoje)}</Typography>
        </Box>
        <BotaoLink href="/agenda" variant="outlined">Ver agenda</BotaoLink>
      </Stack>
      {itens.length === 0 ? (
        <Typography color="text.secondary" sx={{ py: 2 }}>Nenhuma aula ou compromisso hoje.</Typography>
      ) : (
        <Stack spacing={1.25}>
          {itens.map((i) => (
            <Card key={i.id} variant="outlined" sx={{ borderLeft: 5, borderLeftColor: i.cor }}>
              <CardActionArea component={NextLink} href={i.href} sx={{ p: 1.5 }}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                  <Box sx={{ width: 48, flexShrink: 0 }}>
                    <Typography sx={{ fontWeight: 700 }}>{i.hora}</Typography>
                    {i.horaFim && <Typography variant="caption" color="text.secondary">{i.horaFim}</Typography>}
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{i.titulo}</Typography>
                    <Typography variant="body2" color="text.secondary">{i.detalhe}</Typography>
                  </Box>
                  {!i.aula ? (
                    <EventNoteOutlined sx={{ color: "text.secondary" }} />
                  ) : i.feita ? (
                    <Chip size="small" color="success" variant="outlined" icon={<CheckCircleOutline />} label="Chamada feita" />
                  ) : (
                    <Chip size="small" color="primary" label="Fazer chamada" />
                  )}
                </Stack>
              </CardActionArea>
            </Card>
          ))}
        </Stack>
      )}
    </Paper>
  );
}

async function Valores({ profissionalId, mes }: { profissionalId: string; mes: string }) {
  // Mesma regra do relatório: modalidades em que é responsável ou instrutor.
  const turmas = await db.turma.findMany({
    where: { OR: [{ profissionalId }, { horarios: { some: { instrutores: { some: { id: profissionalId } } } } }] },
    select: { id: true },
  });
  const turmaId = { in: turmas.map((t) => t.id) };
  const passado = somarMeses(mes, -1);
  const seguinte = somarMeses(mes, 1);
  const inicio = mesParaData(mes)!;

  const [totais, matriculas, relatorios, aulasComValor] = await Promise.all([
    db.entrada.groupBy({
      by: ["competencia"],
      where: { turmaId, competencia: { in: [mesParaData(passado)!, inicio] } },
      _sum: { valorCentavos: true },
    }),
    db.matricula.findMany({
      where: { turmaId, situacao: "ATIVA", aluno: { ativo: true }, turma: { ativa: true } },
      // As outras modalidades do aluno contam juntas quando são da mesma categoria.
      select: { ...matriculaComPreco, aluno: { select: { turmas: { where: { situacao: "ATIVA", turma: { ativa: true } }, select: matriculaComPreco } } } },
    }),
    db.relatorioEnviado.findMany({
      where: { profissionalId },
      orderBy: [{ mesInicio: "desc" }, { criadoEm: "desc" }],
      take: 12,
      select: { mesInicio: true, periodo: true, dados: true },
    }),
    db.presenca.findMany({
      where: { turmaId, data: { gte: inicio, lt: inicioDoMesSeguinte(inicio) }, OR: [{ experimental: true }, { particular: true }], NOT: { agendadaEm: { not: null }, OR: [{ presente: null }, { presente: false }] } },
      select: { particular: true, entrada: { select: { valorCentavos: true } } },
    }),
  ]);

  const enviados = relatorios.flatMap((r) => {
    const percentual = percentualDoRelatorio(r.dados, profissionalId);
    return percentual === null ? [] : [{ mes: r.mesInicio.toISOString().slice(0, 7), periodo: r.periodo, percentual }];
  });
  const totalDe = (m: string) => totais.find((t) => t.competencia.toISOString().slice(0, 7) === m)?._sum.valorCentavos ?? 0;
  const somaAulas = (particular: boolean) => {
    const aulas = aulasComValor.filter((a) => a.particular === particular);
    return { quantidade: aulas.length, total: aulas.reduce((s, a) => s + (a.entrada?.valorCentavos ?? 0), 0) };
  };
  const previsao = preverMensalidades(matriculas.map((m) => mensalidadeDoAluno(itemMensalidade(m, hojeSP()), m.aluno.turmas.map((o) => itemMensalidade(o, hojeSP()))).valorCentavos));
  const particulares = somaAulas(true);
  const experimentais = somaAulas(false);
  const nomeMes = (m: string) => formatarMes(mesParaData(m)!);
  const contar = (n: number) => `${n} ${n === 1 ? "aula" : "aulas"} em ${nomeMes(mes)}, já no total do mês`;

  const cartoes = [
    { titulo: "Mês passado", mes: passado, total: totalDe(passado), detalhe: nomeMes(passado) },
    { titulo: "Mês atual", mes, total: totalDe(mes), detalhe: `${nomeMes(mes)}, até agora`, destaque: true },
    {
      titulo: "Previsão do mês que vem",
      mes: seguinte,
      total: previsao.totalCentavos,
      detalhe:
        `${nomeMes(seguinte)}, com ${previsao.matriculas} ${previsao.matriculas === 1 ? "matrícula ativa" : "matrículas ativas"}` +
        (previsao.semValor ? ` (${previsao.semValor} sem valor definido)` : ""),
    },
    { titulo: "Aulas particulares", mes, total: particulares.total, detalhe: contar(particulares.quantidade) },
    { titulo: "Aulas experimentais", mes, total: experimentais.total, detalhe: contar(experimentais.quantidade) },
  ];

  return (
    <Box component="section">
      <Typography variant="h2" component="h2">Valores</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Total das suas modalidades e a parte que você recebe.
      </Typography>
      {enviados.length === 0 && (
        <Alert severity="info" sx={{ mb: 2 }}>
          A sua parte aparece aqui depois que a escola enviar o seu primeiro relatório com percentual.
        </Alert>
      )}
      <Grid container spacing={2}>
        {cartoes.map((c, i) => {
          const pct = percentualDoMes(enviados, c.mes);
          const parte = parteDoProfessor(c.total, pct?.percentual);
          return (
            <Grid key={c.titulo} size={{ xs: 12, sm: 6, lg: i < 3 ? 4 : 6 }}>
              <Paper sx={{ p: 2, height: "100%", ...(c.destaque && { borderColor: "primary.main", borderWidth: 2 }) }}>
                <Typography variant="h3" component="h3">{c.titulo}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>{c.detalhe}</Typography>
                <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: "wrap" }}>
                  <Numero rotulo="Total" valor={formatarReais(c.total)} />
                  <Numero rotulo={pct ? `Sua parte (${pct.percentual.toLocaleString("pt-BR")}%)` : "Sua parte"} valor={parte === null ? "A definir" : formatarReais(parte)} />
                </Stack>
              </Paper>
            </Grid>
          );
        })}
      </Grid>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
        {enviados.length > 0 && `Sua parte é calculada com o percentual dos relatórios enviados a você (o mais recente é de ${enviados[0].periodo}). `}
        O valor oficial é o do relatório enviado pela escola.
      </Typography>
    </Box>
  );
}

function Numero({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <Box sx={{ flex: "1 1 120px", minWidth: 0 }}>
      <Typography variant="body2" color="text.secondary">{rotulo}</Typography>
      <Typography sx={{ fontSize: "1.3rem", fontWeight: 700, overflowWrap: "anywhere" }}>{valor}</Typography>
    </Box>
  );
}
