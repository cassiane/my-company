"use client";

import { useState } from "react";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { CampoMes } from "@/components/CampoMes";
import { centavosParaCampo } from "@/lib/dinheiro";
import { FORMAS_PAGAMENTO } from "@/lib/pagamento";

export interface AlunoOpcao {
  id: string;
  nome: string;
  turmaIds: string[];
}

export interface TurmaOpcao {
  id: string;
  nome: string;
  mensalidadeCentavos: number | null;
}

export interface ValoresEntrada {
  alunoId: string;
  turmaId: string;
  competencia: string;
  dataPagamento: string;
  valor: string;
  formaPagamento: string;
  observacoes: string;
}

export function EntradaCampos({
  alunos,
  turmas,
  inicial,
}: {
  alunos: AlunoOpcao[];
  turmas: TurmaOpcao[];
  inicial: ValoresEntrada;
}) {
  const [alunoId, setAlunoId] = useState(inicial.alunoId);
  const [turmaId, setTurmaId] = useState(inicial.turmaId);
  const [valor, setValor] = useState(inicial.valor);

  // Preenche o valor com a mensalidade cadastrada na turma.
  function escolherTurma(id: string) {
    setTurmaId(id);
    const turma = turmas.find((t) => t.id === id);
    if (turma?.mensalidadeCentavos != null) setValor(centavosParaCampo(turma.mensalidadeCentavos));
  }

  function escolherAluno(id: string) {
    setAlunoId(id);
    const aluno = alunos.find((a) => a.id === id);
    if (!aluno) return;
    // Se o aluno está em uma turma só, já escolhe essa turma.
    if (aluno.turmaIds.length === 1) escolherTurma(aluno.turmaIds[0]);
    else if (!aluno.turmaIds.includes(turmaId)) setTurmaId("");
  }

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField select id="alunoId" name="alunoId" label="Aluno" required value={alunoId} onChange={(e) => escolherAluno(e.target.value)}>
          {alunos.map((a) => <MenuItem key={a.id} value={a.id}>{a.nome}</MenuItem>)}
        </TextField>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField select id="turmaId" name="turmaId" label="Modalidade" value={turmaId} onChange={(e) => escolherTurma(e.target.value)}>
          <MenuItem value="">Nenhuma</MenuItem>
          {turmas.map((t) => <MenuItem key={t.id} value={t.id}>{t.nome}</MenuItem>)}
        </TextField>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <CampoMes name="competencia" rotulo="Mês de referência" valorInicial={inicial.competencia} ajuda="É por este mês que o relatório soma a mensalidade." />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }} sx={{ alignSelf: "flex-end" }}>
        <TextField id="dataPagamento" name="dataPagamento" type="date" label="Data do pagamento" required defaultValue={inicial.dataPagamento} slotProps={{ inputLabel: { shrink: true } }} />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField
          id="valor"
          name="valor"
          label="Valor"
          required
          placeholder="150,00"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          slotProps={{ htmlInput: { inputMode: "decimal" }, input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> } }}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField select id="formaPagamento" name="formaPagamento" label="Forma de pagamento" defaultValue={inicial.formaPagamento}>
          {FORMAS_PAGAMENTO.map((f) => <MenuItem key={f.valor} value={f.valor}>{f.nome}</MenuItem>)}
        </TextField>
      </Grid>
      <Grid size={12}>
        <TextField id="observacoes" name="observacoes" label="Observações" multiline minRows={2} defaultValue={inicial.observacoes} />
      </Grid>
    </Grid>
  );
}
