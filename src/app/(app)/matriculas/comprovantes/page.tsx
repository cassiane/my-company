import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import MuiLink from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { STATUS_COMPROVANTE } from "@/lib/comprovantes";
import { dataParaMes, formatarDataHora, formatarMes } from "@/lib/datas";
import { db } from "@/lib/db";
import { exigirFinanceiro } from "@/lib/sessao";
import { SeloBeta } from "@/components/SeloBeta";
import { Tabela } from "@/components/Tabela";
import { BotaoLink, Cabecalho, LinkTexto, Vazio } from "@/components/ui";
import { marcarConferido, recusarComprovante } from "./actions";
import { Recusar } from "./Recusar";

export default async function ComprovantesDosAlunosPage() {
  await exigirFinanceiro();
  const comuns = { omit: { arquivo: true }, include: { aluno: { select: { nome: true } } } } as const;
  const [pendentes, conferidos] = await Promise.all([
    db.comprovanteAluno.findMany({ where: { status: "ENVIADO" }, orderBy: { criadoEm: "asc" }, ...comuns }),
    db.comprovanteAluno.findMany({ where: { status: { not: "ENVIADO" } }, orderBy: { criadoEm: "desc" }, take: 30, ...comuns }),
  ]);
  return (
    <>
      <Cabecalho titulo={<>Comprovantes dos alunos <SeloBeta novidade="areaAluno" /></>} />
      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>Para conferir</Typography>
      {pendentes.length === 0 ? (
        <Paper sx={{ mb: 3 }}><Vazio>Nenhum comprovante para conferir.</Vazio></Paper>
      ) : (
        <Stack spacing={1.5} sx={{ mb: 3 }}>
          {pendentes.map((c) => (
            <Paper key={c.id} sx={{ p: 2 }}>
              <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ justifyContent: "space-between", alignItems: { md: "center" } }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{c.aluno.nome} · {formatarMes(c.competencia)}</Typography>
                  <Typography variant="body2" color="text.secondary">Enviado em {formatarDataHora(c.criadoEm)}</Typography>
                  {c.observacoes && <Typography variant="body2" sx={{ mt: 0.5, overflowWrap: "anywhere", whiteSpace: "pre-line" }}>{c.observacoes}</Typography>}
                </Box>
                <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1, alignItems: "center" }}>
                  <Button component="a" href={`/matriculas/comprovante-aluno/${c.id}`} target="_blank" rel="noopener" variant="outlined">Abrir</Button>
                  <BotaoLink href={`/matriculas/renovar/${c.alunoId}?mes=${dataParaMes(c.competencia)}&comprovante=${c.id}`}>Conferir e renovar</BotaoLink>
                  <form action={async () => { "use server"; await marcarConferido(c.id); }}>
                    <Button type="submit">Só marcar conferido</Button>
                  </form>
                  <Recusar acao={recusarComprovante.bind(null, c.id)} />
                </Stack>
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}

      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>Últimos conferidos</Typography>
      <Tabela
        colunas={[{ titulo: "Aluno" }, { titulo: "Mês" }, { titulo: "Enviado em", esconderNoCelular: true }, { titulo: "Situação" }, { titulo: "" }]}
        vazio="Nenhum comprovante conferido."
        linhas={conferidos.map((c) => [
          <LinkTexto key="a" href={`/matriculas/aluno/${c.alunoId}`}>{c.aluno.nome}</LinkTexto>,
          formatarMes(c.competencia),
          formatarDataHora(c.criadoEm),
          <Chip key="s" size="small" color={STATUS_COMPROVANTE[c.status].cor} label={STATUS_COMPROVANTE[c.status].nome} />,
          <MuiLink key="l" href={`/matriculas/comprovante-aluno/${c.id}`} target="_blank" rel="noopener" underline="hover">Abrir</MuiLink>,
        ])}
      />
    </>
  );
}
