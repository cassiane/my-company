import { redirect } from "next/navigation";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { db } from "@/lib/db";
import { Formulario } from "@/components/Formulario";
import { TelaLogin } from "@/components/TelaLogin";
import { criarPrimeiroAcesso } from "./actions";

export const dynamic = "force-dynamic";

export default async function PrimeiroAcessoPage() {
  if ((await db.usuario.count()) > 0) redirect("/login");
  return (
    <TelaLogin titulo="Primeiro acesso">
      <Typography color="text.secondary" sx={{ mb: 2 }}>Este será o login da administração, com acesso a tudo.</Typography>
      <Formulario acao={criarPrimeiroAcesso} botao="Criar e entrar">
        <TextField id="nome" name="nome" label="Seu nome" required size="medium" />
        <TextField id="email" name="email" type="email" label="E-mail" required size="medium" />
        <TextField id="senha" name="senha" type="password" label="Senha (mínimo 8 caracteres)" required size="medium" slotProps={{ htmlInput: { minLength: 8 } }} />
        <TextField id="confirmacao" name="confirmacao" type="password" label="Repita a senha" required size="medium" slotProps={{ htmlInput: { minLength: 8 } }} />
      </Formulario>
    </TelaLogin>
  );
}
