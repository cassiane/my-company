import { notFound } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { DIAS_SEMANA, corDaTurma, diaBr, diaDaSemana } from "@/lib/agenda";
import { fimDoMes, jaComecou } from "@/lib/areaAluno";
import { db } from "@/lib/db";
import { exigirAluno } from "@/lib/sessao";
import { BotaoLink, Cabecalho, Vazio } from "@/components/ui";
import { BotaoAcao } from "../../BotaoAcao";
import { desfazerRemarcacao, escolherReposicao } from "../../actions";
import { agoraSP, opcoesReposicao } from "../../dados";

const dataHora = (dia: string, hora: string) => `${DIAS_SEMANA[diaDaSemana(dia)].toLowerCase()}, ${diaBr(dia).slice(0, 5)} às ${hora}`;

export default async function ReporPage({ params }: { params: Promise<{ id: string }> }) {
  const { alunos } = await exigirAluno();
  const { id } = await params;
  const r = await db.reposicao.findFirst({
    where: { id, alunoId: { in: alunos.map((a) => a.id) } },
    include: { turma: { select: { nome: true, categoria: true } }, aluno: { select: { nome: true } }, destino: { include: { turma: { select: { nome: true } } } } },
  });
  if (!r) notFound();
  const agora = agoraSP();
  const origem = { turmaId: r.turmaId, dia: r.data.toISOString().slice(0, 10), hora: r.hora };
  const destino = r.destino && { nome: r.destino.turma.nome, dia: r.destino.data.toISOString().slice(0, 10), hora: r.destino.hora };
  const encerrada = !!destino && (r.destino!.presente !== null || jaComecou(destino, agora));
  const opcoes = encerrada ? [] : await opcoesReposicao(r.alunoId, origem);
  const limite = diaBr(fimDoMes(origem.dia)).slice(0, 5);
  const onde = r.turma.categoria ?? r.turma.nome;
  const dias = [...new Set(opcoes.map((o) => o.dia))];

  return (
    <>
      <Cabecalho titulo="Escolher reposição" />
      <Paper sx={{ p: 2, mb: 2 }}>
        {alunos.length > 1 && <Typography variant="body2" color="text.secondary">{r.aluno.nome}</Typography>}
        <Typography>Aula remarcada: <b>{r.turma.nome}</b>, {dataHora(origem.dia, origem.hora)}</Typography>
        {destino && <Typography sx={{ mt: 0.5 }}>Reposição: <b>{destino.nome}</b>, {dataHora(destino.dia, destino.hora)}</Typography>}
        {!encerrada && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Você pode repor em outro horário de {onde} até {limite}, dentro do mesmo mês.
          </Typography>
        )}
        <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1, mt: 2 }}>
          <BotaoLink href="/aluno/aulas" variant="outlined">{destino || encerrada ? "Voltar" : "Escolher depois"}</BotaoLink>
          {!encerrada && !jaComecou(origem, agora) && (
            <BotaoAcao acao={desfazerRemarcacao.bind(null, id)} color="inherit">Quero ir à aula original</BotaoAcao>
          )}
        </Stack>
      </Paper>

      {encerrada ? (
        <Alert severity="info">Esta reposição já aconteceu.</Alert>
      ) : dias.length === 0 ? (
        <Paper><Vazio>Não há outro horário de {onde} com vaga até {limite}. Fale com a escola.</Vazio></Paper>
      ) : (
        <Stack spacing={2}>
          <Typography variant="h6" component="h2">{destino ? "Trocar por outra aula" : "Aulas com vaga"}</Typography>
          {dias.map((dia) => (
            <Box key={dia}>
              <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700, mb: 1 }}>
                {DIAS_SEMANA[diaDaSemana(dia)]}, {diaBr(dia).slice(0, 5)}
              </Typography>
              <Stack spacing={1}>
                {opcoes.filter((o) => o.dia === dia).map((o) => (
                  <Paper key={`${o.turmaId}|${o.hora}`} variant="outlined" sx={{ p: 1.5, borderLeft: 5, borderLeftColor: corDaTurma(o.turmaId) }}>
                    <Stack direction="row" spacing={1.5} sx={{ justifyContent: "space-between", alignItems: "center" }}>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{o.hora}{o.horaFim && `–${o.horaFim}`} · {o.turmaNome}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {[o.professores, o.vagasLivres != null ? `${o.vagasLivres} vaga(s)` : null].filter(Boolean).join(" · ")}
                        </Typography>
                      </Box>
                      <BotaoAcao
                        acao={escolherReposicao.bind(null, id, o.turmaId, o.dia, o.hora)}
                        variant="contained"
                        confirmar={{ titulo: "Confirmar reposição?", texto: `${o.turmaNome}, ${dataHora(o.dia, o.hora)}.`, botao: "Confirmar" }}
                      >
                        Escolher
                      </BotaoAcao>
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            </Box>
          ))}
        </Stack>
      )}
    </>
  );
}
