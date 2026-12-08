import type { Saida } from "@prisma/client";
import { dataParaCampo } from "@/lib/datas";
import { centavosParaCampo } from "@/lib/dinheiro";
import { FORMAS_PAGAMENTO } from "@/lib/pagamento";

export function SaidaCampos({
  saida,
  categorias,
  dataInicial,
}: {
  saida?: Saida;
  categorias: string[];
  dataInicial?: string;
}) {
  return (
    <>
      <div className="campo">
        <label htmlFor="descricao">Descrição *</label>
        <input id="descricao" name="descricao" type="text" required defaultValue={saida?.descricao} placeholder="Ex.: Aluguel de dezembro" />
      </div>
      <div className="linha">
        <div className="campo">
          <label htmlFor="categoria">Categoria</label>
          <input id="categoria" name="categoria" type="text" list="categorias" defaultValue={saida?.categoria ?? ""} placeholder="Ex.: Aluguel" />
          <datalist id="categorias">
            {categorias.map((c) => <option key={c} value={c} />)}
          </datalist>
        </div>
        <div className="campo">
          <label htmlFor="data">Data *</label>
          <input id="data" name="data" type="date" required defaultValue={saida ? dataParaCampo(saida.data) : dataInicial} />
        </div>
      </div>
      <div className="linha">
        <div className="campo">
          <label htmlFor="valor">Valor (R$) *</label>
          <input id="valor" name="valor" type="text" inputMode="decimal" required placeholder="500,00" defaultValue={centavosParaCampo(saida?.valorCentavos)} />
        </div>
        <div className="campo">
          <label htmlFor="formaPagamento">Forma de pagamento</label>
          <select id="formaPagamento" name="formaPagamento" defaultValue={saida?.formaPagamento ?? "PIX"}>
            {FORMAS_PAGAMENTO.map((f) => <option key={f.valor} value={f.valor}>{f.nome}</option>)}
          </select>
        </div>
      </div>
      <div className="campo">
        <label htmlFor="observacoes">Observações</label>
        <textarea id="observacoes" name="observacoes" defaultValue={saida?.observacoes ?? ""} />
      </div>
    </>
  );
}
