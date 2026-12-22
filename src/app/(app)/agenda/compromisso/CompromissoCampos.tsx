import type { Compromisso } from "@prisma/client";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import { dataParaCampo } from "@/lib/datas";

export function CompromissoCampos({ compromisso, dia }: { compromisso?: Compromisso; dia?: string }) {
  const shrink = { inputLabel: { shrink: true } };
  return (
    <Grid container spacing={2}>
      <Grid size={12}>
        <TextField id="titulo" name="titulo" label="Título do compromisso" required defaultValue={compromisso?.titulo} placeholder="Ex.: Consulta médica" />
      </Grid>
      <Grid size={{ xs: 12, sm: 4 }}>
        <TextField id="data" name="data" type="date" label="Dia" required defaultValue={compromisso ? dataParaCampo(compromisso.data) : dia} slotProps={shrink} />
      </Grid>
      <Grid size={{ xs: 6, sm: 4 }}>
        <TextField id="horaInicio" name="horaInicio" type="time" label="Hora inicial" required defaultValue={compromisso?.horaInicio} slotProps={shrink} />
      </Grid>
      <Grid size={{ xs: 6, sm: 4 }}>
        <TextField id="horaFim" name="horaFim" type="time" label="Hora final" required defaultValue={compromisso?.horaFim} slotProps={shrink} />
      </Grid>
      <Grid size={12}>
        <TextField id="observacoes" name="observacoes" label="Observações" multiline minRows={3} defaultValue={compromisso?.observacoes ?? ""} />
      </Grid>
    </Grid>
  );
}
