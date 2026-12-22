import { notFound } from "next/navigation";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { db } from "@/lib/db";
import { enderecoFoto } from "@/lib/fotoTurma";
import { nomeSituacao } from "@/lib/matriculas";
import { exigirFinanceiro } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { BotaoExcluir } from "@/components/BotaoExcluir";
import { Cabecalho, Cartao, LinkTexto } from "@/components/ui";
import { TurmaCampos } from "../TurmaCampos";
import { listarCategorias } from "../categorias";
import { atualizarTurma, excluirTurma } from "../actions";

export default async function EditarTurmaPage({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await exigirFinanceiro();
  const { id } = await params;
  const categorias = await listarCategorias();
  const turma = await db.turma.findUnique({
    where: { id },
    include: {
      horarios: true,
      foto: { select: { atualizadoEm: true } },
      alunos: {
        where: { situacao: { not: "CANCELADA" } },
        include: { aluno: { select: { id: true, nome: true } } },
        orderBy: { aluno: { nome: "asc" } },
      },
    },
  });
  if (!turma) notFound();
  const profissionais = await db.profissional.findMany({
    where: { OR: [{ ativo: true }, { id: turma.profissionalId ?? "" }] },
    orderBy: { nome: "asc" },
    select: { id: true, nome: true },
  });

  return (
    <>
      <Cabecalho titulo={turma.nome}>
        {usuario.papel === "ADMIN" && (
          <BotaoExcluir acao={excluirTurma.bind(null, id)} pergunta={`Excluir a modalidade ${turma.nome}? Os alunos continuam cadastrados.`} />
        )}
      </Cabecalho>
      <Cartao>
        <Formulario acao={atualizarTurma.bind(null, id)}>
          <TurmaCampos turma={turma} profissionais={profissionais} categorias={categorias} mostrarValor horarios={turma.horarios} foto={enderecoFoto(`/turmas/${id}/foto`, turma.foto)} />
        </Formulario>
      </Cartao>
      <Paper sx={{ p: { xs: 2, sm: 3 }, mt: 2, maxWidth: 720 }}>
        <Typography variant="h6" component="h2">Alunos matriculados</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Alunos entram e saem da modalidade pela tela <LinkTexto href="/matriculas">Matrículas</LinkTexto>.
        </Typography>
        {turma.alunos.length === 0 ? (
          <Typography color="text.secondary">Nenhum aluno matriculado.</Typography>
        ) : (
          <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
            {turma.alunos.map((m) => (
              <Chip
                key={m.alunoId}
                component="a"
                href={`/matriculas/aluno/${m.alunoId}`}
                clickable
                variant="outlined"
                color={m.situacao === "ATIVA" ? "success" : "warning"}
                label={m.situacao === "ATIVA" ? m.aluno.nome : `${m.aluno.nome} · ${nomeSituacao(m.situacao).toLowerCase()}`}
              />
            ))}
          </Stack>
        )}
      </Paper>
    </>
  );
}
