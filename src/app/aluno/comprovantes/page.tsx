import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import MuiLink from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { formatarDataHora, formatarMes, mesAtual } from "@/lib/datas";
import { db } from "@/lib/db";
import { STATUS_COMPROVANTE } from "@/lib/comprovantes";
import { exigirAluno } from "@/lib/sessao";
import { BotaoExcluir } from "@/components/BotaoExcluir";
import { CampoComprovante } from "@/components/CampoComprovante";
import { CampoMes } from "@/components/CampoMes";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao, Vazio } from "@/components/ui";
import { AguardandoLiberacao } from "../AguardandoLiberacao";
import { enviarComprovante, excluirComprovante } from "../actions";

export default async function ComprovantesPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { alunos } = await exigirAluno();
  const { ok } = await searchParams;
  if (alunos.length === 0) return <><Cabecalho titulo="Comprovantes" /><AguardandoLiberacao /></>;

  const enviados = await db.comprovanteAluno.findMany({
    where: { alunoId: { in: alunos.map((a) => a.id) } },
    orderBy: { criadoEm: "desc" },
    omit: { arquivo: true },
    include: { aluno: { select: { nome: true } } },
  });

  return (
    <>
      <Cabecalho titulo="Comprovantes" />
      {ok && <Alert severity="success" sx={{ mb: 2, maxWidth: 720 }}>Comprovante enviado. A escola vai conferir.</Alert>}
      <Cartao>
        <Typography variant="h6" component="h2" sx={{ mb: 2 }}>Enviar comprovante</Typography>
        {/* A chave muda a cada envio, para o formulário voltar vazio. */}
        <Formulario key={enviados[0]?.id ?? "novo"} acao={enviarComprovante} botao="Enviar comprovante">
          {alunos.length > 1 ? (
            <TextField select id="alunoId" name="alunoId" label="Aluno" required defaultValue="">
              {alunos.map((a) => <MenuItem key={a.id} value={a.id}>{a.nome}</MenuItem>)}
            </TextField>
          ) : (
            <input type="hidden" name="alunoId" value={alunos[0].id} />
          )}
          <CampoMes name="competencia" rotulo="Mês pago" valorInicial={mesAtual()} />
          <CampoComprovante />
          <TextField id="observacoes" name="observacoes" label="Observações (opcional)" multiline minRows={2} />
        </Formulario>
      </Cartao>

      <Typography variant="h6" component="h2" sx={{ mt: 3, mb: 1 }}>Enviados</Typography>
      {enviados.length === 0 ? (
        <Paper sx={{ maxWidth: 720 }}><Vazio>Nenhum comprovante enviado.</Vazio></Paper>
      ) : (
        <Stack spacing={1.25} sx={{ maxWidth: 720 }}>
          {enviados.map((c) => (
            <Paper key={c.id} variant="outlined" sx={{ p: 1.5 }}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
                <Box sx={{ minWidth: 0 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                    <Typography sx={{ fontWeight: 600 }}>{formatarMes(c.competencia)}</Typography>
                    <Chip size="small" color={STATUS_COMPROVANTE[c.status].cor} label={STATUS_COMPROVANTE[c.status].nome} />
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
                    {alunos.length > 1 && `${c.aluno.nome} · `}Enviado em {formatarDataHora(c.criadoEm)}
                  </Typography>
                  {c.motivoRecusa && <Typography variant="body2" color="error">Motivo: {c.motivoRecusa}</Typography>}
                </Box>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                  <MuiLink href={`/aluno/comprovante/${c.id}`} target="_blank" rel="noopener" underline="hover">Abrir</MuiLink>
                  {c.status === "ENVIADO" && (
                    <BotaoExcluir acao={excluirComprovante.bind(null, c.id)} pergunta={`Excluir o comprovante de ${formatarMes(c.competencia)}?`} />
                  )}
                </Stack>
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}
    </>
  );
}
