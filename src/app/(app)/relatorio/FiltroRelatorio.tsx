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

export function FiltroRelatorioForm({
  profissionais,
  inicial,
}: {
  profissionais: { id: string; nome: string; funcao: string | null }[];
  inicial: { de: string; ate: string; comRateio: boolean; selecionados: string[]; percentuais: Record<string, string> };
}) {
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
              {soma > 0 && soma < 100 && `. Os outros ${fmt(100 - soma)}% aparecem como "não rateado".`}
            </Alert>
          </Box>
        )}

        <div>
          <Button type="submit" variant="contained" size="large" sx={{ width: { xs: "100%", sm: "auto" } }}>
            Gerar relatório
          </Button>
        </div>
      </Stack>
    </Paper>
  );
}
