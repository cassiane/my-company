"use client";

import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormLabel from "@mui/material/FormLabel";
import InputAdornment from "@mui/material/InputAdornment";
import Pagination from "@mui/material/Pagination";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Search from "@mui/icons-material/Search";
import { ordenarAlunos, paginaDeAlunos } from "@/lib/listaAlunos";
import { SeloBeta } from "@/components/SeloBeta";

/**
 * Escolha dos alunos da turma: pesquisa por nome e 5 por página.
 * Quem já está na turma aparece primeiro. As marcações ficam guardadas ao
 * pesquisar ou trocar de página (vão no formulário como campos escondidos).
 */
export function SeletorAlunos({ alunos, jaNaTurma }: { alunos: { id: string; nome: string }[]; jaNaTurma: string[] }) {
  const ordenados = useMemo(() => ordenarAlunos(alunos, jaNaTurma), [alunos, jaNaTurma]);
  const [marcados, setMarcados] = useState<Set<string>>(() => new Set(jaNaTurma));
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const lista = paginaDeAlunos(ordenados, busca, pagina);

  function alternar(id: string) {
    setMarcados((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  }

  return (
    <>
      <Stack direction="row" sx={{ mb: 1, justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <FormLabel component="legend" sx={{ fontWeight: 600, color: "text.primary" }}>Alunos da modalidade</FormLabel>
          <SeloBeta novidade="pesquisaAlunosTurma" />
        </Stack>
        <Typography variant="body2" color="text.secondary">
          {marcados.size === 1 ? "1 aluno marcado" : `${marcados.size} alunos marcados`}
        </Typography>
      </Stack>
      {[...marcados].map((id) => <input key={id} type="hidden" name="alunos" value={id} />)}
      {alunos.length === 0 ? (
        <Typography variant="body2" color="text.secondary">Nenhum aluno cadastrado ainda.</Typography>
      ) : (
        <Paper sx={{ p: 1.5 }}>
          <TextField
            id="buscaAluno"
            label="Pesquisar aluno pelo nome"
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              setPagina(1);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault(); // não envia o formulário
            }}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search /></InputAdornment> } }}
            sx={{ mb: 1 }}
          />
          {lista.total === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>Nenhum aluno encontrado com esse nome.</Typography>
          ) : (
            <Stack>
              {lista.itens.map((a) => (
                <FormControlLabel
                  key={a.id}
                  control={<Checkbox checked={marcados.has(a.id)} onChange={() => alternar(a.id)} />}
                  label={a.nome}
                  sx={{ mr: 0, "& .MuiFormControlLabel-label": { overflowWrap: "anywhere" } }}
                />
              ))}
            </Stack>
          )}
          {lista.totalPaginas > 1 && (
            <Box sx={{ display: "flex", justifyContent: "center", mt: 1 }}>
              <Pagination count={lista.totalPaginas} page={lista.pagina} onChange={(_, p) => setPagina(p)} size="small" color="primary" siblingCount={0} />
            </Box>
          )}
        </Paper>
      )}
    </>
  );
}
