import type { Turma } from "@prisma/client";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { centavosParaCampo } from "@/lib/dinheiro";
import { SeletorAlunos } from "./SeletorAlunos";

export function TurmaCampos({
  turma,
  profissionais,
  alunos,
  alunosDaTurma = [],
  mostrarValor,
}: {
  turma?: Turma;
  profissionais: { id: string; nome: string }[];
  alunos: { id: string; nome: string }[];
  alunosDaTurma?: string[];
  mostrarValor: boolean;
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
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField
          id="capacidade"
          name="capacidade"
          label="Vagas por aula"
          type="number"
          slotProps={{ htmlInput: { min: 1, step: 1 } }}
          defaultValue={turma?.capacidade ?? ""}
          placeholder="Ex.: 15"
          helperText="Aparece na agenda como alunos/vagas."
        />
      </Grid>
      {mostrarValor && (
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            id="mensalidade"
            name="mensalidade"
            label="Valor da mensalidade"
            placeholder="150,00"
            defaultValue={centavosParaCampo(turma?.mensalidadeCentavos)}
            helperText="Já vem preenchido ao lançar uma mensalidade desta modalidade."
            slotProps={{ htmlInput: { inputMode: "decimal" }, input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> } }}
          />
        </Grid>
      )}
      <Grid size={12}>
        <TextField id="descricao" name="descricao" label="Descrição" multiline minRows={2} defaultValue={turma?.descricao ?? ""} />
      </Grid>
      <Grid size={12}>
        <SeletorAlunos alunos={alunos} jaNaTurma={alunosDaTurma} />
      </Grid>
      <Grid size={12}>
        <FormControlLabel control={<Checkbox name="ativa" defaultChecked={turma?.ativa ?? true} />} label="Ativa" />
      </Grid>
    </Grid>
  );
}
