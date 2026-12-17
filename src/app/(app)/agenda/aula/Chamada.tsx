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
import { adicionarAvulso, marcarPresenca, marcarTodosPresentes, removerAvulso } from "../actions";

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
}: {
  turmaId: string;
  dia: string;
  hora: string;
  capacidade: number | null;
  linhas: LinhaChamada[];
  alunos: { id: string; nome: string }[];
}) {
  const router = useRouter();
  const [linhas, setLinhas] = useState(linhasIniciais);
  const [erro, setErro] = useState<string | null>(null);
  const [adicionando, setAdicionando] = useState(false);
  const [escolhido, setEscolhido] = useState<{ id: string; nome: string } | null>(null);
  const [pendente, iniciar] = useTransition();

  // Quando o servidor manda a lista atualizada, ela passa a valer.
  useEffect(() => setLinhas(linhasIniciais), [linhasIniciais]);

  const presentes = linhas.filter((l) => l.presente === true).length;
  const faltas = linhas.filter((l) => l.presente === false).length;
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
    const ids = linhas.map((l) => l.alunoId);
    setLinhas((ls) => ls.map((l) => (l.presente === null ? { ...l, presente: true } : l)));
    executar(() => marcarTodosPresentes(turmaId, dia, hora, ids));
  }

  function adicionar() {
    if (!escolhido) return;
    const aluno = escolhido;
    setLinhas((ls) =>
      [...ls, { alunoId: aluno.id, nome: aluno.nome, avulso: true, presente: true }].sort((a, b) =>
        a.nome.localeCompare(b.nome, "pt-BR"),
      ),
    );
    setAdicionando(false);
    setEscolhido(null);
    executar(() => adicionarAvulso(turmaId, dia, hora, aluno.id));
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
            <Chip size="small" label={capacidade ? `${linhas.length}/${capacidade} alunos` : `${linhas.length} alunos`} />
            <Chip size="small" color="success" label={`${presentes} presentes`} />
            <Chip size="small" color="error" variant="outlined" label={`${faltas} faltas`} />
            {pendente && <Chip size="small" variant="outlined" label="Salvando..." />}
          </Stack>
        </Box>
        <Button variant="outlined" startIcon={<DoneAll />} onClick={todosPresentes} disabled={linhas.every((l) => l.presente !== null)}>
          Marcar todos presentes
        </Button>
      </Stack>

      {erro && <Alert severity="error" sx={{ mb: 2 }}>{erro}</Alert>}

      {linhas.length === 0 ? (
        <Typography color="text.secondary" sx={{ py: 3, textAlign: "center" }}>
          Esta modalidade ainda não tem alunos. Use “Adicionar aluno” para incluir alguém nesta aula.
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
                  {l.avulso ? "Avulso (só nesta aula)" : "Agenda fixa"}
                </Typography>
                <Typography sx={{ fontWeight: 500, overflowWrap: "anywhere" }}>{l.nome}</Typography>
              </Box>
              <ToggleButtonGroup
                exclusive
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
              {l.avulso && (
                <IconButton size="small" onClick={() => remover(l.alunoId)} aria-label={`Tirar ${l.nome} desta aula`} title="Tirar desta aula">
                  <PersonRemoveOutlined fontSize="small" />
                </IconButton>
              )}
            </Paper>
          ))}
        </Stack>
      )}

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

      <Dialog open={adicionando} onClose={() => setAdicionando(false)} fullWidth maxWidth="sm">
        <DialogTitle>Adicionar aluno nesta aula</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            O aluno entra só nesta aula, já com presença. Para incluir na modalidade toda semana, edite a modalidade.
          </Typography>
          <Autocomplete
            options={disponiveis}
            getOptionLabel={(a) => a.nome}
            value={escolhido}
            onChange={(_, v) => setEscolhido(v)}
            noOptionsText="Nenhum aluno encontrado"
            renderInput={(params) => <TextField {...params} label="Pesquisar aluno" autoFocus />}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAdicionando(false)}>Cancelar</Button>
          <Button variant="contained" onClick={adicionar} disabled={!escolhido}>Adicionar</Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
