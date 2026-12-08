import type { Profissional } from "@prisma/client";

export function ProfissionalCampos({ profissional }: { profissional?: Profissional }) {
  return (
    <>
      <div className="linha">
        <div className="campo">
          <label htmlFor="nome">Nome *</label>
          <input id="nome" name="nome" type="text" required defaultValue={profissional?.nome} />
        </div>
        <div className="campo">
          <label htmlFor="funcao">Função</label>
          <input id="funcao" name="funcao" type="text" defaultValue={profissional?.funcao ?? ""} placeholder="Ex.: Professora" />
        </div>
      </div>
      <div className="linha">
        <div className="campo">
          <label htmlFor="cpf">CPF</label>
          <input id="cpf" name="cpf" type="text" defaultValue={profissional?.cpf ?? ""} />
        </div>
        <div className="campo">
          <label htmlFor="telefone">Telefone</label>
          <input id="telefone" name="telefone" type="text" defaultValue={profissional?.telefone ?? ""} />
        </div>
      </div>
      <div className="campo">
        <label htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" defaultValue={profissional?.email ?? ""} />
      </div>
      <label className="checagem">
        <input type="checkbox" name="ativo" defaultChecked={profissional?.ativo ?? true} /> Ativo
      </label>
    </>
  );
}
