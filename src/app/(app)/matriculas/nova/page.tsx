import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { db } from "@/lib/db";
import { hojeSP } from "@/lib/matriculas";
import { exigirFinanceiro } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { criarMatricula } from "../actions";

export default async function NovaMatriculaPage({ searchParams }: { searchParams: Promise<{ aluno?: string }> }) {
  await exigirFinanceiro();
  const { aluno = "" } = await searchParams;
  const [alunos, turmas] = await Promise.all([
    db.aluno.findMany({ where: { OR: [{ ativo: true }, { id: aluno }] }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    db.turma.findMany({ where: { ativa: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
  ]);
  return (
    <>
      <Cabecalho titulo="Nova matrícula" />
      <Cartao>
        <Formulario acao={criarMatricula} botao="Matricular">
          <Grid container spacing={2}>
            <Grid size={12}>
              <TextField select id="alunoId" name="alunoId" label="Aluno" required defaultValue={alunos.some((a) => a.id === aluno) ? aluno : ""}>
                {alunos.map((a) => <MenuItem key={a.id} value={a.id}>{a.nome}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 7 }}>
              <TextField select id="turmaId" name="turmaId" label="Modalidade" required defaultValue="">
                {turmas.map((t) => <MenuItem key={t.id} value={t.id}>{t.nome}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 5 }}>
              <TextField id="dataInicio" name="dataInicio" label="Início" type="date" defaultValue={hojeSP()} required />
            </Grid>
          </Grid>
        </Formulario>
      </Cartao>
    </>
  );
}
