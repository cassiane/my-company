import type { Aluno } from "@prisma/client";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormGroup from "@mui/material/FormGroup";
import FormLabel from "@mui/material/FormLabel";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { dataParaCampo } from "@/lib/datas";
import { centavosParaCampo } from "@/lib/dinheiro";

export function AlunoCampos({
  aluno,
  turmas,
  turmasDoAluno = [],
  mostrarValor,
}: {
  aluno?: Aluno;
  turmas: { id: string; nome: string }[];
  turmasDoAluno?: string[];
  mostrarValor: boolean;
}) {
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
      {mostrarValor && (
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            id="mensalidade"
            name="mensalidade"
            label="Valor da mensalidade"
            placeholder="150,00"
            defaultValue={centavosParaCampo(aluno?.mensalidadeCentavos)}
            helperText="Já vem preenchido ao lançar uma mensalidade deste aluno."
            slotProps={{ htmlInput: { inputMode: "decimal" }, input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> } }}
          />
        </Grid>
      )}
      <Grid size={12}>
        <FormLabel component="legend" sx={{ mb: 1, fontWeight: 600, color: "text.primary" }}>Turmas</FormLabel>
        {turmas.length === 0 ? (
          <Typography variant="body2" color="text.secondary">Nenhuma turma cadastrada ainda.</Typography>
        ) : (
          <Paper sx={{ p: 1.5, maxHeight: 260, overflowY: "auto" }}>
            <FormGroup sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
              {turmas.map((t) => (
                <FormControlLabel
                  key={t.id}
                  control={<Checkbox name="turmas" value={t.id} defaultChecked={turmasDoAluno.includes(t.id)} />}
                  label={t.nome}
                />
              ))}
            </FormGroup>
          </Paper>
        )}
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
