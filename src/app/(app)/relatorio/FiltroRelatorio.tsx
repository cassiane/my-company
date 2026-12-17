"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { CampoMes } from "@/components/CampoMes";
import { lerPercentual } from "@/lib/percentual";

const SEM_TURMA = "sem";

export function FiltroRelatorioForm({
  profissionais,
  turmas,
  inicial,
}: {
  profissionais: { id: string; nome: string; funcao: string | null }[];
  turmas: { id: string; nome: string; ativa: boolean }[];
  inicial: {
    de: string;
    ate: string;
    comRateio: boolean;
    selecionados: string[];
    percentuais: Record<string, string>;
    turmas: string[];
    filtrouTurmas: boolean;
  };
}) {
  const opcoesTurma = [
    ...turmas.map((t) => ({ id: t.id, nome: t.ativa ? t.nome : `${t.nome} (inativa)` })),
    { id: SEM_TURMA, nome: "Sem modalidade" },
  ];
  const [turmasMarcadas, setTurmasMarcadas] = useState<string[]>(
    inicial.filtrouTurmas ? inicial.turmas : opcoesTurma.map((o) => o.id),
  );
  const todasTurmas = opcoesTurma.every((o) => turmasMarcadas.includes(o.id));
  const algumaTurma = opcoesTurma.some((o) => turmasMarcadas.includes(o.id));
  const [comRateio, setComRateio] = useState(inicial.comRateio);
  const [marcados, setMarcados] = useState<string[]>(inicial.selecionados);
  const [pcts, setPcts] = useState<Record<string, string>>(inicial.percentuais);

  const soma = marcados.filter((id) => profissionais.some((p) => p.id === id)).reduce((s, id) => s + (lerPercentual(pcts[id] ?? "") ?? 0), 0);
  const fmt = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

  return (
    <Paper component="form" sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack spacing={2.5}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <CampoMes name="de" rotulo="Mês de referência inicial" valorInicial={inicial.de} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <CampoMes name="ate" rotulo="Mês de referência final" valorInicial={inicial.ate} />
          </Grid>
        </Grid>

        <Box>
          <input type="hidden" name="tf" value="1" />
          <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>Modalidades no relatório</Typography>
          <Paper sx={{ p: 1 }}>
            <FormControlLabel
              sx={{ px: 1, width: "100%", borderBottom: 1, borderColor: "divider", mr: 0 }}
              control={
                <Checkbox
                  checked={todasTurmas}
                  indeterminate={!todasTurmas && algumaTurma}
                  onChange={(e) => setTurmasMarcadas(e.target.checked ? opcoesTurma.map((o) => o.id) : [])}
                />
              }
              label={<Typography sx={{ fontWeight: 600 }}>Todas as modalidades</Typography>}
            />
            <Grid container sx={{ px: 1 }}>
              {opcoesTurma.map((o) => (
                <Grid key={o.id} size={{ xs: 12, sm: 6, md: 4 }} sx={{ minWidth: 0 }}>
                  <FormControlLabel
                    sx={{ minWidth: 0, maxWidth: "100%", mr: 0 }}
                    control={
                      <Checkbox
                        name="t"
                        value={o.id}
                        checked={turmasMarcadas.includes(o.id)}
                        onChange={(e) =>
                          setTurmasMarcadas(
                            e.target.checked ? [...turmasMarcadas, o.id] : turmasMarcadas.filter((m) => m !== o.id),
                          )
                        }
                      />
                    }
                    label={<Typography noWrap>{o.nome}</Typography>}
                  />
                </Grid>
              ))}
            </Grid>
          </Paper>
          {!algumaTurma && (
            <Alert severity="warning" sx={{ mt: 1.5 }}>Marque ao menos uma modalidade.</Alert>
          )}
        </Box>

        <FormControlLabel
          control={<Switch name="rateio" value="1" checked={comRateio} onChange={(e) => setComRateio(e.target.checked)} />}
          label="Mostrar rateio das entradas entre profissionais"
        />

        {comRateio && (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>Profissionais e percentuais</Typography>
            {profissionais.length === 0 ? (
              <Typography variant="body2" color="text.secondary">Nenhum profissional ativo cadastrado.</Typography>
            ) : (
              <Paper sx={{ p: 1 }}>
                {profissionais.map((p) => {
                  const marcado = marcados.includes(p.id);
                  return (
                    <Stack
                      key={p.id}
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: "center", justifyContent: "space-between", py: 0.5, px: 1, borderBottom: 1, borderColor: "divider", "&:last-of-type": { borderBottom: 0 } }}
                    >
                      <FormControlLabel
                        sx={{ minWidth: 0, flex: 1, mr: 0 }}
                        control={
                          <Checkbox
                            name="p"
                            value={p.id}
                            checked={marcado}
                            onChange={(e) =>
                              setMarcados(e.target.checked ? [...marcados, p.id] : marcados.filter((m) => m !== p.id))
                            }
                          />
                        }
                        label={
                          <Box sx={{ minWidth: 0 }}>
                            <Typography noWrap>{p.nome}</Typography>
                            {p.funcao && <Typography variant="caption" color="text.secondary" noWrap component="div">{p.funcao}</Typography>}
                          </Box>
                        }
                      />
                      <TextField
                        name={`pct_${p.id}`}
                        placeholder="0"
                        disabled={!marcado}
                        value={pcts[p.id] ?? ""}
                        onChange={(e) => setPcts({ ...pcts, [p.id]: e.target.value })}
                        sx={{ width: 110, flexShrink: 0 }}
                        fullWidth={false}
                        slotProps={{
                          htmlInput: { inputMode: "decimal", "aria-label": `Percentual de ${p.nome}`, style: { textAlign: "right" } },
                          input: { endAdornment: <InputAdornment position="end">%</InputAdornment> },
                        }}
                      />
                    </Stack>
                  );
                })}
              </Paper>
            )}
            <Alert severity={soma > 100 ? "error" : "info"} sx={{ mt: 1.5 }}>
              Soma: {fmt(soma)}%
              {soma > 100 && " (não pode passar de 100%)"}
              {soma > 0 && soma < 100 && `. Os outros ${fmt(100 - soma)}% ficam com a Escola.`}
            </Alert>
          </Box>
        )}

        <div>
          <Button type="submit" variant="contained" size="large" disabled={!algumaTurma} sx={{ width: { xs: "100%", sm: "auto" } }}>
            Gerar relatório
          </Button>
        </div>
      </Stack>
    </Paper>
  );
}
