export function FiltroMes({ mes, rotulo }: { mes: string; rotulo: string }) {
  return (
    <form className="filtros">
      <div className="campo">
        <label htmlFor="mes">{rotulo}</label>
        <input id="mes" name="mes" type="month" defaultValue={mes} required />
      </div>
      <button className="botao secundario" type="submit">Filtrar</button>
    </form>
  );
}
