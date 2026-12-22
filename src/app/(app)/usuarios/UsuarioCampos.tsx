import type { Usuario } from "@prisma/client";
import Checkbox from "@mui/material/Checkbox";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormLabel from "@mui/material/FormLabel";
import Grid from "@mui/material/Grid";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { PAPEIS } from "@/lib/usuarios";

export function UsuarioCampos({ usuario, profissionais }: { usuario?: Usuario; profissionais: { id: string; nome: string }[] }) {
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField id="nome" name="nome" label="Nome" required defaultValue={usuario?.nome} />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField id="email" name="email" type="email" label="E-mail (usado no login)" required defaultValue={usuario?.email} />
      </Grid>
      <Grid size={12}>
        <FormControl>
          <FormLabel id="papel-rotulo" sx={{ fontWeight: 600, color: "text.primary" }}>Papel</FormLabel>
          <RadioGroup aria-labelledby="papel-rotulo" name="papel" defaultValue={usuario?.papel ?? "PROFESSOR"}>
            {PAPEIS.map((p) => (
              <FormControlLabel
                key={p.valor}
                value={p.valor}
                control={<Radio />}
                sx={{ alignItems: "flex-start", my: 0.5, "& .MuiRadio-root": { pt: 0.25 } }}
                label={
                  <span>
                    <Typography component="span" sx={{ fontWeight: 600 }}>{p.nome}</Typography>
                    <Typography component="span" variant="body2" color="text.secondary" sx={{ display: "block" }}>{p.descricao}</Typography>
                  </span>
                }
              />
            ))}
          </RadioGroup>
        </FormControl>
      </Grid>
      <Grid size={12}>
        <TextField
          select
          id="profissionalId"
          name="profissionalId"
          label="Profissional (para professores)"
          defaultValue={usuario?.profissionalId ?? ""}
          helperText="Liga este acesso ao cadastro do professor, para ele fazer a chamada só das aulas dele e ver os relatórios enviados a ele."
        >
          <MenuItem value="">Nenhum</MenuItem>
          {profissionais.map((p) => (
            <MenuItem key={p.id} value={p.id}>{p.nome}</MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField
          id="senha"
          name="senha"
          type="password"
          label={usuario ? "Nova senha (opcional)" : "Senha inicial"}
          helperText={usuario ? "Deixe em branco para manter a atual." : "Mínimo de 8 caracteres."}
          required={!usuario}
          autoComplete="new-password"
          slotProps={{ htmlInput: { minLength: 8 } }}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField id="confirmacao" name="confirmacao" type="password" label="Repita a senha" required={!usuario} autoComplete="new-password" slotProps={{ htmlInput: { minLength: 8 } }} />
      </Grid>
      {usuario && (
        <Grid size={12}>
          <FormControlLabel control={<Checkbox name="ativo" defaultChecked={usuario.ativo} />} label="Acesso ativo (desmarque para bloquear o login)" />
        </Grid>
      )}
    </Grid>
  );
}
