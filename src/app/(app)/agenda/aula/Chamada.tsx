"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import Check from "@mui/icons-material/Check";
import Close from "@mui/icons-material/Close";
import DoneAll from "@mui/icons-material/DoneAll";
import PersonAddAlt from "@mui/icons-material/PersonAddAlt";
import PersonRemoveOutlined from "@mui/icons-material/PersonRemoveOutlined";
import type { LinhaChamada } from "@/lib/agenda";
import { adicionarNaAula, marcarPresenca, marcarTodosPresentes, removerAvulso, type TipoInclusao } from "../actions";

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}

export function Chamada({
  turmaId,
  dia,
  hora,
  capacidade,
  linhas: linhasIniciais,
  alunos,
  valorExperimental,
  somenteLeitura,
}: {
  turmaId: string;
  dia: string;
  hora: string;
  capacidade: number | null;
  linhas: LinhaChamada[];
  alunos: { id: string; nome: string }[];
  /** Valor da aula experimental no cadastro da modalidade ("" = não informado). */
  valorExperimental: string;
  /** Aula de outro professor: mostra a lista sem deixar mudar. */
  somenteLeitura: boolean;
}) {
  const router = useRouter();
  const [linhas, setLinhas] = useState(linhasIniciais);
  const [erro, setErro] = useState<string | null>(null);
  const [adicionando, setAdicionando] = useState(false);
  const [escolhido, setEscolhido] = useState<{ id: string; nome: string } | null>(null);
  const [nomeDigitado, setNomeDigitado] = useState("");
  const [telefone, setTelefone] = useState("");
  const [tipo, setTipo] = useState<TipoInclusao>("experimental");
  const comValor = tipo !== "avulso";
  const [valor, setValor] = useState(valorExperimental);
  const [erroInclusao, setErroInclusao] = useState<string | null>(null);
  const [incluindo, setIncluindo] = useState(false);
  const [pendente, iniciar] = useTransition();

  // Quando o servidor manda a lista atualizada, ela passa a valer.
  useEffect(() => setLinhas(linhasIniciais), [linhasIniciais]);

  const presentes = linhas.filter((l) => l.presente === true).length;
  const faltas = linhas.filter((l) => l.presente === false).length;
  const esperados = linhas.filter((l) => !l.remarcou);
  const naLista = useMemo(() => new Set(linhas.map((l) => l.alunoId)), [linhas]);
  const disponiveis = alunos.filter((a) => !naLista.has(a.id));

  function executar(acao: () => Promise<void>) {
    setErro(null);
    iniciar(async () => {
      try {
        await acao();
        router.refresh();
      } catch {
        setErro("Não foi possível salvar. Confira a internet e tente de novo.");
        router.refresh();
      }
    });
  }

  function marcar(alunoId: string, presente: boolean | null) {
    setLinhas((ls) => ls.map((l) => (l.alunoId === alunoId ? { ...l, presente } : l)));
    executar(() => marcarPresenca(turmaId, dia, hora, alunoId, presente));
  }

  function todosPresentes() {
    const ids = esperados.map((l) => l.alunoId);
    setLinhas((ls) => ls.map((l) => (l.presente === null && !l.remarcou ? { ...l, presente: true } : l)));
    executar(() => marcarTodosPresentes(turmaId, dia, hora, ids));
  }

  const alunoNovo = !escolhido && nomeDigitado.trim() !== "";

  function fecharInclusao() {
    setAdicionando(false);
    setEscolhido(null);
    setNomeDigitado("");
    setTelefone("");
    setValor(valorExperimental);
    setTipo("experimental");
    setErroInclusao(null);
  }

  async function adicionar() {
    if (!escolhido && !alunoNovo) return;
    setErroInclusao(null);
    setIncluindo(true);
    try {
      const r = await adicionarNaAula(turmaId, dia, hora, {
        alunoId: escolhido?.id,
        nomeNovo: escolhido ? undefined : nomeDigitado,
        telefone,
        tipo,
        valor,
      });
      if (r.erro) {
        setErroInclusao(r.erro);
        return;
      }
      fecharInclusao();
      router.refresh();
    } catch {
      setErroInclusao("Não foi possível salvar. Confira a internet e tente de novo.");
    } finally {
      setIncluindo(false);
    }
  }

  function remover(alunoId: string) {
    setLinhas((ls) => ls.filter((l) => l.alunoId !== alunoId));
    executar(() => removerAvulso(turmaId, dia, hora, alunoId));
  }

  return (
    <Paper sx={{ p: { xs: 1.5, sm: 2.5 } }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, mb: 2 }}>
        <Box>
          <Typography variant="overline" sx={{ fontWeight: 700, color: "text.secondary" }}>Lista de presença</Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }} useFlexGap>
            <Chip size="small" label={capacidade ? `${esperados.length}/${capacidade} alunos` : `${esperados.length} alunos`} />
            <Chip size="small" color="success" label={`${presentes} presentes`} />
            <Chip size="small" color="error" variant="outlined" label={`${faltas} faltas`} />
            {pendente && <Chip size="small" variant="outlined" label="Salvando..." />}
          </Stack>
        </Box>
        {!somenteLeitura && (
          <Button variant="outlined" startIcon={<DoneAll />} onClick={todosPresentes} disabled={esperados.every((l) => l.presente !== null)}>
            Marcar todos presentes
          </Button>
        )}
      </Stack>

      {erro && <Alert severity="error" sx={{ mb: 2 }}>{erro}</Alert>}

      {linhas.length === 0 ? (
        <Typography color="text.secondary" sx={{ py: 3, textAlign: "center" }}>
          Esta modalidade ainda não tem alunos matriculados.{!somenteLeitura && " Use “Adicionar aluno” para incluir alguém nesta aula."}
        </Typography>
      ) : (
        <Stack spacing={1}>
          {linhas.map((l) => (
            <Paper
              key={l.alunoId}
              variant="outlined"
              sx={{
                p: 1.25,
                display: "flex",
                alignItems: "center",
                gap: 1.25,
                bgcolor: l.presente === true ? "rgba(46,125,50,0.06)" : l.presente === false ? "rgba(211,47,47,0.06)" : undefined,
              }}
            >
              <Avatar sx={{ width: 36, height: 36, fontSize: "0.85rem", bgcolor: "action.selected", color: "text.primary" }}>
                {iniciais(l.nome)}
              </Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", textTransform: "uppercase", lineHeight: 1.2 }}>
                  {l.experimental || l.particular
                    ? `Aula ${l.particular ? "particular" : "experimental"}${l.valorCentavos ? ` · R$ ${(l.valorCentavos / 100).toFixed(2).replace(".", ",")}` : l.valorCentavos === 0 ? " · gratuita" : " · valor a combinar"}${l.agendada ? " · marcada pelo aluno" : ""}`
                    : l.reposicao ? "Reposição (só nesta aula)" : l.avulso ? "Avulso (só nesta aula)" : "Matriculado"}
                </Typography>
                <Typography sx={{ fontWeight: 500, overflowWrap: "anywhere" }}>{l.nome}</Typography>
                {l.checkin && <Chip size="small" color="success" variant="outlined" label="Fez check-in" />}
                {l.remarcou && <Chip size="small" color="warning" variant="outlined" label="Avisou que não vem" />}
              </Box>
              <ToggleButtonGroup
                exclusive
                disabled={somenteLeitura}
                size="small"
                value={l.presente === null ? null : l.presente ? "p" : "f"}
                onChange={(_, v: "p" | "f" | null) => marcar(l.alunoId, v === null ? null : v === "p")}
                aria-label={`Presença de ${l.nome}`}
                sx={{ flexShrink: 0 }}
              >
                <ToggleButton
                  value="p"
                  aria-label="Presente"
                  title="Presente"
                  sx={{ px: { xs: 1, sm: 1.5 }, "&.Mui-selected, &.Mui-selected:hover": { bgcolor: "success.main", color: "#fff" } }}
                >
                  <Check fontSize="small" />
                  <Box component="span" sx={{ display: { xs: "none", sm: "inline" }, ml: 0.5 }}>Presente</Box>
                </ToggleButton>
                <ToggleButton
                  value="f"
                  aria-label="Falta"
                  title="Falta"
                  sx={{ px: { xs: 1, sm: 1.5 }, "&.Mui-selected, &.Mui-selected:hover": { bgcolor: "error.main", color: "#fff" } }}
                >
                  <Close fontSize="small" />
                  <Box component="span" sx={{ display: { xs: "none", sm: "inline" }, ml: 0.5 }}>Falta</Box>
                </ToggleButton>
              </ToggleButtonGroup>
              {l.avulso && !somenteLeitura && (
                <IconButton size="small" onClick={() => remover(l.alunoId)} aria-label={`Tirar ${l.nome} desta aula`} title="Tirar desta aula">
                  <PersonRemoveOutlined fontSize="small" />
                </IconButton>
              )}
            </Paper>
          ))}
        </Stack>
      )}

      {!somenteLeitura && (
        <Button
          fullWidth
          variant="contained"
          size="large"
          startIcon={<PersonAddAlt />}
          onClick={() => setAdicionando(true)}
          sx={{ mt: 2, borderRadius: 6 }}
        >
          Adicionar aluno
        </Button>
      )}

      <Dialog open={adicionando} onClose={fecharInclusao} fullWidth maxWidth="sm">
        <DialogTitle>Adicionar aluno nesta aula</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
              color="primary"
              value={tipo}
              onChange={(_, v: TipoInclusao | null) => {
                if (!v) return;
                setTipo(v);
                setValor(v === "experimental" ? valorExperimental : "");
              }}
            >
              <ToggleButton value="experimental">Experimental</ToggleButton>
              <ToggleButton value="particular">Particular</ToggleButton>
              <ToggleButton value="avulso">Avulso</ToggleButton>
            </ToggleButtonGroup>
            <Typography variant="body2" color="text.secondary">
              O aluno entra só nesta aula, já com presença. Pesquise um aluno cadastrado ou digite o nome de um aluno novo.
            </Typography>
            {erroInclusao && <Alert severity="error">{erroInclusao}</Alert>}
            <Autocomplete
              freeSolo
              options={disponiveis}
              getOptionLabel={(a) => (typeof a === "string" ? a : a.nome)}
              value={escolhido}
              onChange={(_, v) => setEscolhido(typeof v === "string" ? null : v)}
              inputValue={nomeDigitado}
              onInputChange={(_, v, motivo) => {
                setNomeDigitado(v);
                if (motivo === "input") setEscolhido(null);
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Aluno"
                  autoFocus
                  helperText={alunoNovo ? `Novo aluno: “${nomeDigitado.trim()}” será cadastrado.` : " "}
                />
              )}
            />
            {alunoNovo && (
              <TextField label="Telefone (opcional)" value={telefone} onChange={(e) => setTelefone(e.target.value)} slotProps={{ htmlInput: { inputMode: "tel" } }} />
            )}
            {comValor && (
              <TextField
                label={`Valor da aula ${tipo}`}
                required
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                placeholder="40,00"
                helperText="Use 0 se a aula for gratuita."
                slotProps={{ htmlInput: { inputMode: "decimal" }, input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> } }}
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={fecharInclusao}>Cancelar</Button>
          <Button
            variant="contained"
            onClick={adicionar}
            disabled={incluindo || (!escolhido && !alunoNovo) || (comValor && valor.trim() === "")}
          >
            {incluindo ? "Salvando..." : "Adicionar"}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
