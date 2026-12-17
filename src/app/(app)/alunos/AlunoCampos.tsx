import type { Aluno } from "@prisma/client";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import { dataParaCampo } from "@/lib/datas";

export function AlunoCampos({ aluno }: { aluno?: Aluno }) {
  return (
    <Grid container spacing={2}>
      <Grid size={12}>
        <TextField id="nome" name="nome" label="Nome" required defaultValue={aluno?.nome} />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField id="dataNascimento" name="dataNascimento" type="date" label="Data de nascimento" defaultValue={dataParaCampo(aluno?.dataNascimento)} slotProps={{ inputLabel: { shrink: true } }} />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField id="responsavel" name="responsavel" label="Responsável" defaultValue={aluno?.responsavel ?? ""} />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField id="telefone" name="telefone" label="Telefone" type="tel" defaultValue={aluno?.telefone ?? ""} />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField id="email" name="email" type="email" label="E-mail" defaultValue={aluno?.email ?? ""} />
      </Grid>
      <Grid size={12}>
        <TextField id="observacoes" name="observacoes" label="Observações" multiline minRows={3} defaultValue={aluno?.observacoes ?? ""} />
      </Grid>
      <Grid size={12}>
        <FormControlLabel control={<Checkbox name="ativo" defaultChecked={aluno?.ativo ?? true} />} label="Ativo" />
      </Grid>
    </Grid>
  );
}
