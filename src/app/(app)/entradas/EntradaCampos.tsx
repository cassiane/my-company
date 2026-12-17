"use client";

import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import { CampoMes } from "@/components/CampoMes";

export interface ValoresEntrada {
  titulo: string;
  competencia: string;
  valor: string;
  observacoes: string;
}

/** Entrada genérica: título, mês de referência, valor e observação. Mensalidades vêm das Matrículas. */
export function EntradaCampos({ inicial }: { inicial: ValoresEntrada }) {
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, sm: 8 }}>
        <TextField id="titulo" name="titulo" label="Título" required defaultValue={inicial.titulo} placeholder="Ex.: Venda de uniformes" />
      </Grid>
      <Grid size={{ xs: 12, sm: 4 }}>
        <TextField
          id="valor"
          name="valor"
          label="Valor"
          required
          placeholder="150,00"
          defaultValue={inicial.valor}
          slotProps={{ htmlInput: { inputMode: "decimal" }, input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> } }}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <CampoMes name="competencia" rotulo="Mês de referência" valorInicial={inicial.competencia} ajuda="É por este mês que o relatório soma a entrada." />
      </Grid>
      <Grid size={12}>
        <TextField id="observacoes" name="observacoes" label="Observações" multiline minRows={2} defaultValue={inicial.observacoes} />
      </Grid>
    </Grid>
  );
}
