import type { Usuario } from "@prisma/client";
import { PAPEIS } from "@/lib/usuarios";

export function UsuarioCampos({ usuario }: { usuario?: Usuario }) {
  return (
    <>
      <div className="linha">
        <div className="campo">
          <label htmlFor="nome">Nome *</label>
          <input id="nome" name="nome" type="text" required defaultValue={usuario?.nome} />
        </div>
        <div className="campo">
          <label htmlFor="email">E-mail (usado no login) *</label>
          <input id="email" name="email" type="email" required defaultValue={usuario?.email} />
        </div>
      </div>
      <div className="campo">
        <label>Papel *</label>
        {PAPEIS.map((p) => (
          <label key={p.valor} className="checagem">
            <input type="radio" name="papel" value={p.valor} required defaultChecked={(usuario?.papel ?? "PROFESSOR") === p.valor} />
            <span><strong>{p.nome}</strong>: <span className="dica">{p.descricao}</span></span>
          </label>
        ))}
      </div>
      <div className="linha">
        <div className="campo">
          <label htmlFor="senha">{usuario ? "Nova senha (deixe em branco para manter)" : "Senha inicial *"}</label>
          <input id="senha" name="senha" type="password" minLength={8} required={!usuario} autoComplete="new-password" />
        </div>
        <div className="campo">
          <label htmlFor="confirmacao">Repita a senha</label>
          <input id="confirmacao" name="confirmacao" type="password" minLength={8} required={!usuario} autoComplete="new-password" />
        </div>
      </div>
      {usuario && (
        <label className="checagem">
          <input type="checkbox" name="ativo" defaultChecked={usuario.ativo} /> Acesso ativo (desmarque para bloquear o login)
        </label>
      )}
    </>
  );
}
