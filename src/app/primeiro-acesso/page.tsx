import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { Formulario } from "@/components/Formulario";
import { criarPrimeiroAcesso } from "./actions";

export const dynamic = "force-dynamic";

export default async function PrimeiroAcessoPage() {
  if ((await db.usuario.count()) > 0) redirect("/login");
  return (
    <div className="tela-login">
      <div className="cartao">
        <h1>Primeiro acesso</h1>
        <p className="dica">Este será o login da administração, com acesso a tudo.</p>
        <Formulario acao={criarPrimeiroAcesso} botao="Criar e entrar">
          <div className="campo">
            <label htmlFor="nome">Seu nome</label>
            <input id="nome" name="nome" type="text" required />
          </div>
          <div className="campo">
            <label htmlFor="email">E-mail</label>
            <input id="email" name="email" type="email" required />
          </div>
          <div className="campo">
            <label htmlFor="senha">Senha (mínimo 8 caracteres)</label>
            <input id="senha" name="senha" type="password" required minLength={8} />
          </div>
          <div className="campo">
            <label htmlFor="confirmacao">Repita a senha</label>
            <input id="confirmacao" name="confirmacao" type="password" required minLength={8} />
          </div>
        </Formulario>
      </div>
    </div>
  );
}
