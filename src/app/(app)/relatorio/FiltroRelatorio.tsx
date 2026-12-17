"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import InputAdornment from "@mui/material/InputAdornment";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { CampoMes } from "@/components/CampoMes";
import { lerPercentual } from "@/lib/percentual";

const SEM_TURMA = "sem";
const ESCOLA = "escola";

export function FiltroRelatorioForm({
  profissionais,
  turmas,
  inicial,
}: {
  profissionais: { id: string; nome: string; funcao: string | null }[];
  turmas: { id: string; nome: string; ativa: boolean; profissionalIds: string[] }[];
  inicial: {
    de: string;
    ate: string;
    comRateio: boolean;
    selecionados: string[];
    percentuais: Record<string, string>;
    turmas: string[];
    filtrouTurmas: boolean;
    prof: string;
  };
}) {
  const [prof, setProf] = useState(inicial.prof);
  const opcoesDe = (p: string) =>
    p
      ? turmas.filter((t) => t.profissionalIds.includes(p)).map((t) => ({ id: t.id, nome: t.ativa ? t.nome : `${t.nome} (inativa)` }))
      : [
          ...turmas.map((t) => ({ id: t.id, nome: t.ativa ? t.nome : `${t.nome} (inativa)` })),
          { id: SEM_TURMA, nome: "Sem modalidade" },
        ];
  const opcoesTurma = opcoesDe(prof);
  const [turmasMarcadas, setTurmasMarcadas] = useState<string[]>(
    inicial.filtrouTurmas ? inicial.turmas : opcoesTurma.map((o) => o.id),
  );
  // Com um professor escolhido, o rateio mostra só ele e a Escola; no relatório geral, todos.
  const participantes = [
    ...(prof ? profissionais.filter((p) => p.id === prof) : profissionais),
    { id: ESCOLA, nome: "Escola", funcao: null as string | null },
  ];

  function escolherProfessor(p: string) {
    setProf(p);
    setTurmasMarcadas(opcoesDe(p).map((o) => o.id));
    if (p) setMarcados((m) => (m.includes(p) ? m : [...m, p]));
  }

  const [pctTodos, setPctTodos] = useState("");
  /** Põe o mesmo percentual em todos os professores da lista (a Escola fica como está). */
  function aplicarATodos() {
    const ids = participantes.filter((p) => p.id !== ESCOLA).map((p) => p.id);
    setPcts((atual) => ({ ...atual, ...Object.fromEntries(ids.map((id) => [id, pctTodos])) }));
    setMarcados((m) => [...new Set([...m, ...ids])]);
  }
  const todasTurmas = opcoesTurma.every((o) => turmasMarcadas.includes(o.id));
  const algumaTurma = opcoesTurma.some((o) => turmasMarcadas.includes(o.id));
  const [comRateio, setComRateio] = useState(inicial.comRateio);
  const [marcados, setMarcados] = useState<string[]>(inicial.selecionados);
  const [pcts, setPcts] = useState<Record<string, string>>(inicial.percentuais);

  const escolaMarcada = marcados.includes(ESCOLA);
  const soma = marcados.filter((id) => participantes.some((p) => p.id === id)).reduce((s, id) => s + (lerPercentual(pcts[id] ?? "") ?? 0), 0);
  const fmt = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

  return (
    <Paper component="form" sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack spacing={2.5}>
        <TextField select id="prof" name="prof" label="Professor" value={prof} onChange={(e) => escolherProfessor(e.target.value)} sx={{ maxWidth: { md: 420 } }}>
          <MenuItem value="">Geral (todas as modalidades, com saídas)</MenuItem>
          {profissionais.map((p) => <MenuItem key={p.id} value={p.id}>{p.nome}</MenuItem>)}
        </TextField>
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
          <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
            {prof ? "Modalidades do professor" : "Modalidades no relatório"}
          </Typography>
          {prof && opcoesTurma.length === 0 && (
            <Alert severity="warning" sx={{ mb: 1 }}>Este professor não é responsável nem instrutor de nenhuma modalidade.</Alert>
          )}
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
          label="Fazer o rateio das entradas (professores e Escola)"
        />

        {comRateio && (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>Quem recebe e o percentual de cada</Typography>
            <Stack direction="row" spacing={1} sx={{ mb: 1.5, alignItems: "center" }}>
              <TextField
                size="small"
                label="Percentual"
                placeholder="0"
                value={pctTodos}
                onChange={(e) => setPctTodos(e.target.value)}
                sx={{ width: 140 }}
                fullWidth={false}
                slotProps={{
                  htmlInput: { inputMode: "decimal", style: { textAlign: "right" } },
                  input: { endAdornment: <InputAdornment position="end">%</InputAdornment> },
                }}
              />
              <Button variant="outlined" onClick={aplicarATodos} disabled={lerPercentual(pctTodos) === null}>
                Aplicar a todos
              </Button>
            </Stack>
            {(
              <Paper sx={{ p: 1 }}>
                {participantes.map((p) => {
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
              {soma > 0 && soma < 100 && (escolaMarcada ? `. Faltam ${fmt(100 - soma)}% para fechar 100% (ficam como não rateado).` : `. Os outros ${fmt(100 - soma)}% ficam com a Escola.`)}
            </Alert>
          </Box>
        )}

        <div>
          <Button type="submit" variant="contained" size="large" disabled={!algumaTurma || (comRateio && soma > 100)} sx={{ width: { xs: "100%", sm: "auto" } }}>
            Gerar relatório
          </Button>
        </div>
      </Stack>
    </Paper>
  );
}
