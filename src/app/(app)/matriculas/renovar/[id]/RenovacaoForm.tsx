"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import MuiLink from "@mui/material/Link";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AttachFile from "@mui/icons-material/AttachFile";
import type { SituacaoMatricula } from "@prisma/client";
import { CampoMes } from "@/components/CampoMes";
import { Formulario } from "@/components/Formulario";
import { centavosParaCampo, reaisParaCentavos } from "@/lib/dinheiro";
import type { EstadoForm } from "@/lib/form";
import { COMPROVANTE_MAX_BYTES, nomeSituacao } from "@/lib/matriculas";
import { DESCONTO_PERCENTUAL, cobraPorVezes, mensalidadeDoAluno, type ItemMensalidade } from "@/lib/mensalidade";
import { FORMAS_PAGAMENTO } from "@/lib/pagamento";
import { formatarReais } from "@/lib/rateio";

type Modalidade = { id: string; nome: string; situacao: SituacaoMatricula; preco: ItemMensalidade; jaRenovada: boolean };

export function RenovacaoForm({
  acao,
  mes,
  hoje,
  modalidades,
  comprovanteAluno,
}: {
  acao: (estado: EstadoForm, form: FormData) => Promise<EstadoForm>;
  mes: string;
  hoje: string;
  modalidades: Modalidade[];
  /** Comprovante enviado pelo aluno, usado se nenhum outro for anexado. */
  comprovanteAluno: { id: string; arquivoNome: string; observacoes: string | null } | null;
}) {
  const [marcadas, setMarcadas] = useState(() => new Set(modalidades.filter((m) => !m.jaRenovada).map((m) => m.id)));
  // Só os valores que a equipe digitou; os outros seguem as modalidades marcadas (aulas da mesma categoria e desconto).
  const [digitados, setDigitados] = useState<Record<string, string>>({});
  const noMes = modalidades.filter((m) => m.jaRenovada || marcadas.has(m.id)).map((m) => m.preco);
  const calculo = Object.fromEntries(modalidades.map((m) => [m.id, mensalidadeDoAluno(m.preco, noMes)]));
  const valores = Object.fromEntries(modalidades.map((m) => [m.id, digitados[m.id] ?? centavosParaCampo(calculo[m.id].valorCentavos)]));
  const comDesconto = modalidades.filter((m) => marcadas.has(m.id) && digitados[m.id] === undefined && calculo[m.id].descontoCentavos > 0);
  const desconto = comDesconto.reduce((s, m) => s + calculo[m.id].descontoCentavos, 0);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const total = modalidades.reduce((s, m) => s + (marcadas.has(m.id) ? reaisParaCentavos(valores[m.id] ?? "") ?? 0 : 0), 0);
  const grande = arquivo != null && arquivo.size > COMPROVANTE_MAX_BYTES;

  function alternar(id: string, sim: boolean) {
    setMarcadas((s) => {
      const n = new Set(s);
      if (sim) n.add(id);
      else n.delete(id);
      return n;
    });
  }

  return (
    <Formulario acao={acao} botao="Renovar matrícula">
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <CampoMes name="competencia" rotulo="Mês da renovação" valorInicial={mes} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }} sx={{ display: "flex", alignItems: "flex-end" }}>
          <TextField id="dataPagamento" name="dataPagamento" label="Data do pagamento" type="date" required defaultValue={hoje} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField select id="formaPagamento" name="formaPagamento" label="Forma de pagamento" required defaultValue="PIX">
            {FORMAS_PAGAMENTO.map((f) => <MenuItem key={f.valor} value={f.valor}>{f.nome}</MenuItem>)}
          </TextField>
        </Grid>
      </Grid>

      <Box>
        <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>Modalidades renovadas neste pagamento</Typography>
        {modalidades.length === 0 && <Typography color="text.secondary">Este aluno não tem matrícula ativa ou pausada.</Typography>}
        <Stack spacing={1}>
          {modalidades.map((m) => (
            <Paper key={m.id} variant="outlined" sx={{ p: 1.5 }}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}>
                <FormControlLabel
                  sx={{ minWidth: 0, mr: 0 }}
                  control={
                    <Checkbox
                      name="turmas"
                      value={m.id}
                      checked={marcadas.has(m.id)}
                      disabled={m.jaRenovada}
                      onChange={(e) => alternar(m.id, e.target.checked)}
                    />
                  }
                  label={
                    <span>
                      {m.nome}
                      <Typography component="span" variant="body2" color="text.secondary">
                        {m.jaRenovada ? " · já renovada neste mês" : m.situacao !== "ATIVA" ? ` · ${nomeSituacao(m.situacao).toLowerCase()}` : ""}
                        {!cobraPorVezes(m.preco) ? "" : calculo[m.id].vezes ? ` · ${calculo[m.id].vezes}x na semana em ${m.preco.categoria ?? m.nome}` : " · horários do aluno não marcados"}
                      </Typography>
                    </span>
                  }
                />
                <TextField
                  size="small"
                  name={`valor_${m.id}`}
                  label="Valor"
                  value={valores[m.id] ?? ""}
                  onChange={(e) => setDigitados((v) => ({ ...v, [m.id]: e.target.value }))}
                  disabled={!marcadas.has(m.id)}
                  placeholder="150,00"
                  sx={{ width: { xs: "100%", sm: 160 } }}
                  slotProps={{ htmlInput: { inputMode: "decimal" }, input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> } }}
                />
              </Stack>
            </Paper>
          ))}
        </Stack>
        {desconto > 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1, textAlign: "right" }}>
            Valores já com {DESCONTO_PERCENTUAL}% de desconto por {calculo[comDesconto[0].id].aulasDesconto} aulas na semana (− {formatarReais(desconto)})
          </Typography>
        )}
        <Typography sx={{ mt: 1, fontWeight: 600, textAlign: "right" }}>Total: {formatarReais(total)}</Typography>
      </Box>

      <Box>
        <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>Comprovante de pagamento</Typography>
        {comprovanteAluno && (
          <Typography variant="body2" sx={{ mb: 1, overflowWrap: "anywhere" }}>
            <input type="hidden" name="comprovanteAlunoId" value={comprovanteAluno.id} />
            Enviado pelo aluno:{" "}
            <MuiLink href={`/matriculas/comprovante-aluno/${comprovanteAluno.id}`} target="_blank" rel="noopener">{comprovanteAluno.arquivoNome}</MuiLink>
            {comprovanteAluno.observacoes && ` (“${comprovanteAluno.observacoes}”)`}. Anexe outro só se quiser trocar.
          </Typography>
        )}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
          <Button component="label" variant="outlined" startIcon={<AttachFile />}>
            {arquivo ? "Trocar arquivo" : "Anexar comprovante"}
            <input
              hidden
              type="file"
              name="comprovante"
              accept="application/pdf,image/*"
              onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
            />
          </Button>
          <Typography variant="body2" color={grande ? "error" : "text.secondary"} sx={{ overflowWrap: "anywhere" }}>
            {arquivo ? (grande ? `${arquivo.name}: maior que 3 MB` : arquivo.name) : "PDF ou foto, até 3 MB (opcional)"}
          </Typography>
        </Stack>
      </Box>

      <TextField id="observacoes" name="observacoes" label="Observações" multiline minRows={2} />
    </Formulario>
  );
}
