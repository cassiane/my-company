import type { Profissional } from "@prisma/client";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";

export function ProfissionalCampos({ profissional }: { profissional?: Profissional }) {
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField id="nome" name="nome" label="Nome" required defaultValue={profissional?.nome} />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField id="funcao" name="funcao" label="Função" defaultValue={profissional?.funcao ?? ""} placeholder="Ex.: Professora" />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField id="cpf" name="cpf" label="CPF" defaultValue={profissional?.cpf ?? ""} slotProps={{ htmlInput: { inputMode: "numeric" } }} />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField id="telefone" name="telefone" label="Telefone" type="tel" defaultValue={profissional?.telefone ?? ""} />
      </Grid>
      <Grid size={12}>
        <TextField id="email" name="email" type="email" label="E-mail" defaultValue={profissional?.email ?? ""} />
      </Grid>
      <Grid size={12}>
        <FormControlLabel control={<Checkbox name="ativo" defaultChecked={profissional?.ativo ?? true} />} label="Ativo" />
      </Grid>
    </Grid>
  );
}
