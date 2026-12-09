import type { Turma } from "@prisma/client";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormGroup from "@mui/material/FormGroup";
import FormLabel from "@mui/material/FormLabel";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

export function TurmaCampos({
  turma,
  profissionais,
  alunos,
  alunosDaTurma = [],
}: {
  turma?: Turma;
  profissionais: { id: string; nome: string }[];
  alunos: { id: string; nome: string }[];
  alunosDaTurma?: string[];
}) {
  return (
    <Grid container spacing={2}>
      <Grid size={12}>
        <TextField id="nome" name="nome" label="Nome" required defaultValue={turma?.nome} placeholder="Ex.: Ballet Infantil" />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField id="diasHorario" name="diasHorario" label="Dias e horário" defaultValue={turma?.diasHorario ?? ""} placeholder="Seg e Qua, 18h às 19h" />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField select id="profissionalId" name="profissionalId" label="Profissional responsável" defaultValue={turma?.profissionalId ?? ""}>
          <MenuItem value="">Nenhum</MenuItem>
          {profissionais.map((p) => <MenuItem key={p.id} value={p.id}>{p.nome}</MenuItem>)}
        </TextField>
      </Grid>
      <Grid size={12}>
        <TextField id="descricao" name="descricao" label="Descrição" multiline minRows={2} defaultValue={turma?.descricao ?? ""} />
      </Grid>
      <Grid size={12}>
        <FormLabel component="legend" sx={{ mb: 1, fontWeight: 600, color: "text.primary" }}>Alunos da turma</FormLabel>
        {alunos.length === 0 ? (
          <Typography variant="body2" color="text.secondary">Nenhum aluno cadastrado ainda.</Typography>
        ) : (
          <Paper sx={{ p: 1.5, maxHeight: 300, overflowY: "auto" }}>
            <FormGroup sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
              {alunos.map((a) => (
                <FormControlLabel
                  key={a.id}
                  control={<Checkbox name="alunos" value={a.id} defaultChecked={alunosDaTurma.includes(a.id)} />}
                  label={a.nome}
                />
              ))}
            </FormGroup>
          </Paper>
        )}
      </Grid>
      <Grid size={12}>
        <FormControlLabel control={<Checkbox name="ativa" defaultChecked={turma?.ativa ?? true} />} label="Ativa" />
      </Grid>
    </Grid>
  );
}
