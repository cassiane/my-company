import Alert from "@mui/material/Alert";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { sugerirAluno } from "@/lib/areaAluno";
import { formatarData, formatarDataHora } from "@/lib/datas";
import { db } from "@/lib/db";
import { exigirFinanceiro } from "@/lib/sessao";
import { BotaoExcluir } from "@/components/BotaoExcluir";
import { PedidosDeSenha } from "@/components/PedidosDeSenha";
import { pedidosDeSenha } from "@/lib/recuperacao";
import { Formulario } from "@/components/Formulario";
import { SeloBeta } from "@/components/SeloBeta";
import { Tabela } from "@/components/Tabela";
import { Cabecalho, LinkTexto, Situacao, Vazio } from "@/components/ui";
import { liberarRegistro, recusarRegistro } from "./actions";

export default async function AcessosDeAlunosPage() {
  await exigirFinanceiro();
  const [usuarios, livres, pedidos] = await Promise.all([
    db.usuario.findMany({ where: { papel: "ALUNO" }, orderBy: { nome: "asc" }, include: { alunos: { select: { nome: true }, orderBy: { nome: "asc" } } } }),
    db.aluno.findMany({ where: { ativo: true, usuarioId: null }, orderBy: { nome: "asc" }, select: { id: true, nome: true, email: true, telefone: true } }),
    pedidosDeSenha({ papel: "ALUNO" }),
  ]);
  const pendentes = usuarios.filter((u) => u.alunos.length === 0);
  const liberados = usuarios.filter((u) => u.alunos.length > 0);

  return (
    <>
      <Cabecalho titulo={<>Acessos de alunos <SeloBeta novidade="areaAluno" /></>} />
      <Alert severity="info" sx={{ mb: 2 }}>
        O aluno se registra pela tela de login, em “Sou aluno: criar meu acesso”. Confira quem é e ligue ao cadastro certo: depois de liberado, ele vê as aulas e os comprovantes desse aluno.
      </Alert>

      <PedidosDeSenha pedidos={pedidos} />

      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>Aguardando liberação</Typography>
      {pendentes.length === 0 ? (
        <Paper sx={{ mb: 3 }}><Vazio>Nenhum registro aguardando.</Vazio></Paper>
      ) : (
        <Stack spacing={1.5} sx={{ mb: 3 }}>
          {pendentes.map((u) => {
            const sugestao = sugerirAluno(u, livres);
            return (
              <Paper key={u.id} sx={{ p: 2 }}>
                <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "flex-start", mb: 2 }}>
                  <div>
                    <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{u.nome}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
                      {[u.email, u.telefone, u.dataNascimento && `nasc. ${formatarData(u.dataNascimento)}`].filter(Boolean).join(" · ")}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">Registrado em {formatarDataHora(u.criadoEm)}</Typography>
                  </div>
                  <BotaoExcluir acao={recusarRegistro.bind(null, u.id)} pergunta={`Recusar e apagar o registro de ${u.nome}?`} />
                </Stack>
                <Formulario acao={liberarRegistro.bind(null, u.id)} botao="Liberar acesso">
                  <TextField
                    select
                    id={`aluno-${u.id}`}
                    name="alunoId"
                    label="Aluno deste acesso"
                    required
                    defaultValue={sugestao?.id ?? ""}
                    helperText={sugestao ? "Sugestão pelo nome, e-mail ou telefone. Confira antes de liberar." : "Nenhum cadastro parecido. Escolha na lista ou cadastre como aluno novo."}
                  >
                    <MenuItem value="novo">Cadastrar como aluno novo</MenuItem>
                    {livres.map((a) => <MenuItem key={a.id} value={a.id}>{a.nome}</MenuItem>)}
                  </TextField>
                </Formulario>
              </Paper>
            );
          })}
        </Stack>
      )}

      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>Liberados</Typography>
      <Tabela
        colunas={[{ titulo: "Acesso" }, { titulo: "E-mail", esconderNoCelular: true }, { titulo: "Alunos" }, { titulo: "Situação" }]}
        vazio="Nenhum acesso liberado."
        linhas={liberados.map((u) => [
          <LinkTexto key="n" href={`/alunos/acessos/${u.id}`}>{u.nome}</LinkTexto>,
          u.email,
          u.alunos.map((a) => a.nome).join(", "),
          <Situacao key="s" ativo={u.ativo} nao="Bloqueado" />,
        ])}
      />
    </>
  );
}
