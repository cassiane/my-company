import type { Aluno } from "@prisma/client";
import { dataParaCampo } from "@/lib/datas";
import { centavosParaCampo } from "@/lib/dinheiro";

export function AlunoCampos({
  aluno,
  turmas,
  turmasDoAluno = [],
  mostrarValor,
}: {
  aluno?: Aluno;
  turmas: { id: string; nome: string }[];
  turmasDoAluno?: string[];
  mostrarValor: boolean;
}) {
  return (
    <>
      <div className="campo">
        <label htmlFor="nome">Nome *</label>
        <input id="nome" name="nome" type="text" required defaultValue={aluno?.nome} />
      </div>
      <div className="linha">
        <div className="campo">
          <label htmlFor="dataNascimento">Data de nascimento</label>
          <input id="dataNascimento" name="dataNascimento" type="date" defaultValue={dataParaCampo(aluno?.dataNascimento)} />
        </div>
        <div className="campo">
          <label htmlFor="responsavel">Responsável</label>
          <input id="responsavel" name="responsavel" type="text" defaultValue={aluno?.responsavel ?? ""} />
        </div>
      </div>
      <div className="linha">
        <div className="campo">
          <label htmlFor="telefone">Telefone</label>
          <input id="telefone" name="telefone" type="text" defaultValue={aluno?.telefone ?? ""} />
        </div>
        <div className="campo">
          <label htmlFor="email">E-mail</label>
          <input id="email" name="email" type="email" defaultValue={aluno?.email ?? ""} />
        </div>
      </div>
      {mostrarValor && (
        <div className="campo">
          <label htmlFor="mensalidade">Valor da mensalidade (R$)</label>
          <input id="mensalidade" name="mensalidade" type="text" inputMode="decimal" placeholder="150,00" defaultValue={centavosParaCampo(aluno?.mensalidadeCentavos)} />
          <span className="dica">Já vem preenchido quando você lançar uma mensalidade deste aluno.</span>
        </div>
      )}
      <div className="campo">
        <label>Turmas</label>
        {turmas.length === 0 ? (
          <span className="dica">Nenhuma turma cadastrada ainda.</span>
        ) : (
          <div className="lista-checagem">
            {turmas.map((t) => (
              <label key={t.id} className="checagem">
                <input type="checkbox" name="turmas" value={t.id} defaultChecked={turmasDoAluno.includes(t.id)} />
                {t.nome}
              </label>
            ))}
          </div>
        )}
      </div>
      <div className="campo">
        <label htmlFor="observacoes">Observações</label>
        <textarea id="observacoes" name="observacoes" defaultValue={aluno?.observacoes ?? ""} />
      </div>
      <label className="checagem">
        <input type="checkbox" name="ativo" defaultChecked={aluno?.ativo ?? true} /> Ativo
      </label>
    </>
  );
}
