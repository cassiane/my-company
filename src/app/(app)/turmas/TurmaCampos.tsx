import type { Turma } from "@prisma/client";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { hojeSP } from "@/lib/agenda";
import { centavosParaCampo } from "@/lib/dinheiro";
import { cabeNoCadastro, frequenciaDe, horariosVigentes, type HorarioAgenda } from "@/lib/horariosModalidade";
import { resumoHorarios } from "@/lib/modalidades";
import { CampoFoto } from "@/components/CampoFoto";
import { LinkTexto } from "@/components/ui";
import { CampoCategoria } from "./CampoCategoria";
import { CampoDiasHora } from "./CampoDiasHora";

export function TurmaCampos({
  turma,
  profissionais,
  categorias,
  mostrarValor,
  foto = null,
  horarios = [],
}: {
  turma?: Turma;
  profissionais: { id: string; nome: string }[];
  /** Categorias já usadas. */
  categorias: string[];
  mostrarValor: boolean;
  /** Endereço da foto atual. */
  foto?: string | null;
  /** Horários da modalidade na agenda. */
  horarios?: HorarioAgenda[];
}) {
  const hoje = hojeSP();
  const vigentes = horariosVigentes(horarios, hoje);
  return (
    <Grid container spacing={2}>
      <Grid size={12}>
        <TextField id="nome" name="nome" label="Nome" required defaultValue={turma?.nome} placeholder="Ex.: Ballet Infantil" />
      </Grid>
      <Grid size={12}>
        <CampoCategoria atual={turma?.categoria ?? ""} categorias={categorias} />
      </Grid>
      <Grid size={12}>
        {cabeNoCadastro(vigentes) ? (
          <CampoDiasHora
            dias={vigentes.map((h) => h.diaSemana)}
            inicio={vigentes[0]?.horaInicio ?? ""}
            fim={vigentes[0]?.horaFim ?? ""}
            frequencia={vigentes[0] ? frequenciaDe(vigentes[0]) : "SEMANAL"}
            desde={vigentes[0]?.dataInicio && frequenciaDe(vigentes[0]) !== "SEMANAL" ? vigentes[0].dataInicio.toISOString().slice(0, 10) : hoje}
            textoAntigo={vigentes.length ? null : (turma?.diasHorario ?? null)}
          />
        ) : (
          <>
            <Typography sx={{ fontWeight: 600 }}>Dias e horário</Typography>
            {resumoHorarios(vigentes, hoje).map((l) => <Typography key={l} variant="body2">{l}</Typography>)}
            <Typography variant="body2" color="text.secondary">
              Esta modalidade tem horários diferentes entre si. Para mudar, use os <LinkTexto href="/agenda/horarios">Horários da agenda</LinkTexto>.
            </Typography>
          </>
        )}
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
            helperText="Já vem preenchido na renovação. Se o valor muda com as aulas por semana, este é o de 1x."
            slotProps={{ htmlInput: { inputMode: "decimal" }, input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> } }}
          />
        </Grid>
      )}
      {mostrarValor &&
        ([
          ["mensalidade2x", "Mensalidade de 2x na semana", turma?.mensalidade2xCentavos],
          ["mensalidade3x", "Mensalidade de 3x ou mais", turma?.mensalidade3xCentavos],
        ] as const).map(([nome, rotulo, valor]) => (
          <Grid key={nome} size={{ xs: 12, sm: 6 }}>
            <TextField
              id={nome}
              name={nome}
              label={rotulo}
              defaultValue={centavosParaCampo(valor)}
              helperText="Opcional. Conta os horários da matrícula, somando as modalidades da mesma categoria."
              slotProps={{ htmlInput: { inputMode: "decimal" }, input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> } }}
            />
          </Grid>
        ))}
      {mostrarValor && (
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            id="experimental"
            name="experimental"
            label="Valor da aula experimental"
            placeholder="40,00"
            defaultValue={centavosParaCampo(turma?.experimentalCentavos)}
            helperText="Use 0 se for gratuita. Vazio, o aluno vê “a combinar”."
            slotProps={{ htmlInput: { inputMode: "decimal" }, input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> } }}
          />
        </Grid>
      )}
      <Grid size={12}>
        <TextField id="descricao" name="descricao" label="Descrição" multiline minRows={2} defaultValue={turma?.descricao ?? ""} />
      </Grid>
      <Grid size={12}>
        <CampoFoto atual={foto} />
      </Grid>
      <Grid size={12}>
        <FormControlLabel control={<Checkbox name="ativa" defaultChecked={turma?.ativa ?? true} />} label="Ativa" />
      </Grid>
    </Grid>
  );
}
