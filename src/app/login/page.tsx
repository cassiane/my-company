import Link from "next/link";
import { db } from "@/lib/db";
import { Formulario } from "@/components/Formulario";
import { entrar } from "./actions";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const semUsuarios = (await db.usuario.count()) === 0;
  return (
    <div className="tela-login">
      <div className="cartao">
        <h1>Cadastro de Alunos</h1>
        {semUsuarios ? (
          <p>
            Ainda não há ninguém cadastrado.{" "}
            <Link href="/primeiro-acesso">Criar o primeiro acesso (administração)</Link>
          </p>
        ) : (
          <Formulario acao={entrar} botao="Entrar">
            <div className="campo">
              <label htmlFor="email">E-mail</label>
              <input id="email" name="email" type="email" required autoComplete="username" />
            </div>
            <div className="campo">
              <label htmlFor="senha">Senha</label>
              <input id="senha" name="senha" type="password" required autoComplete="current-password" />
            </div>
          </Formulario>
        )}
      </div>
    </div>
  );
}
