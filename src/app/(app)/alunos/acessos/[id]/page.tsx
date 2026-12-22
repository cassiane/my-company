import { notFound } from "next/navigation";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import { db } from "@/lib/db";
import { exigirFinanceiro } from "@/lib/sessao";
import { GerarLinkSenha } from "@/components/GerarLinkSenha";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { atualizarAcessoAluno } from "../actions";
import { EscolherAlunos } from "./EscolherAlunos";

export default async function AcessoDoAlunoPage({ params }: { params: Promise<{ id: string }> }) {
  await exigirFinanceiro();
  const { id } = await params;
  const usuario = await db.usuario.findFirst({ where: { id, papel: "ALUNO" }, include: { alunos: { select: { id: true, nome: true }, orderBy: { nome: "asc" } } } });
  if (!usuario) notFound();
  const opcoes = await db.aluno.findMany({
    where: { OR: [{ usuarioId: id }, { ativo: true, usuarioId: null }] },
    orderBy: { nome: "asc" },
    select: { id: true, nome: true },
  });
  return (
    <>
      <Cabecalho titulo={`Acesso: ${usuario.nome}`} />
      <Stack spacing={2}>
      <Cartao>
        <Typography color="text.secondary" sx={{ mb: 2, overflowWrap: "anywhere" }}>
          {[usuario.email, usuario.telefone].filter(Boolean).join(" · ")}
        </Typography>
        <Formulario acao={atualizarAcessoAluno.bind(null, id)}>
          <EscolherAlunos opcoes={opcoes} iniciais={usuario.alunos} />
          <TextField id="senha" name="senha" type="password" label="Nova senha (opcional)" helperText="Use se o aluno esqueceu a senha. Em branco, mantém a atual." autoComplete="new-password" slotProps={{ htmlInput: { minLength: 8 } }} />
          <TextField id="confirmacao" name="confirmacao" type="password" label="Repita a senha" autoComplete="new-password" slotProps={{ htmlInput: { minLength: 8 } }} />
          <FormControlLabel control={<Checkbox name="ativo" defaultChecked={usuario.ativo} />} label="Acesso ativo (desmarque para bloquear o login)" />
        </Formulario>
      </Cartao>
      <Cartao>
        <Typography variant="h6" component="h2" sx={{ mb: 1 }}>Link para nova senha</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Gere um link e envie só a esta pessoa: ela mesma escolhe a nova senha.
        </Typography>
        <GerarLinkSenha usuarioId={usuario.id} nome={usuario.nome} telefone={usuario.telefone} />
      </Cartao>
      </Stack>
    </>
  );
}
