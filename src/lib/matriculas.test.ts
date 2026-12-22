import { frequentaHorario } from "./matriculas";
import { describe, expect, it } from "vitest";
import { devePausar, estadoRenovacao, validarComprovante } from "./matriculas";

const m = (situacao: "ATIVA" | "PAUSADA" | "CANCELADA" = "ATIVA", inicio = "2027-10-05") => ({
  turmaId: "t1",
  situacao,
  dataInicio: new Date(`${inicio}T00:00:00Z`),
});

describe("pausa automática", () => {
  it("não pausa até o dia 10", () => {
    expect(devePausar(m(), new Set(), "2027-12-10")).toBe(false);
  });
  it("pausa a partir do dia 11 sem renovação", () => {
    expect(devePausar(m(), new Set(), "2027-12-11")).toBe(true);
  });
  it("não pausa quem renovou", () => {
    expect(devePausar(m(), new Set(["t1"]), "2027-12-20")).toBe(false);
  });
  it("não pausa matrícula feita neste mês", () => {
    expect(devePausar(m("ATIVA", "2027-12-15"), new Set(), "2027-12-20")).toBe(false);
  });
  it("só mexe em matrícula ativa", () => {
    expect(devePausar(m("CANCELADA"), new Set(), "2027-12-20")).toBe(false);
    expect(devePausar(m("PAUSADA"), new Set(), "2027-12-20")).toBe(false);
  });
});

describe("estado da renovação", () => {
  it("renovada quando há pagamento", () => {
    expect(estadoRenovacao(m(), true, "2027-12", "2027-12-20")).toBe("renovada");
  });
  it("pendente no prazo e atrasada depois", () => {
    expect(estadoRenovacao(m(), false, "2027-12", "2027-12-03")).toBe("pendente");
    expect(estadoRenovacao(m(), false, "2027-12", "2027-12-11")).toBe("atrasada");
    expect(estadoRenovacao(m(), false, "2027-11", "2027-12-03")).toBe("atrasada");
  });
  it("mês futuro fica pendente", () => {
    expect(estadoRenovacao(m(), false, "2028-01", "2027-12-20")).toBe("pendente");
  });
  it("cancelada ou começou depois não se aplica", () => {
    expect(estadoRenovacao(m("CANCELADA"), false, "2027-12", "2027-12-20")).toBe("nao_se_aplica");
    expect(estadoRenovacao(m("ATIVA", "2028-01-02"), false, "2027-12", "2027-12-20")).toBe("nao_se_aplica");
  });
});

describe("antes de janeiro/2027", () => {
  const antiga = m("ATIVA", "2026-10-05");
  it("não pausa nem marca atraso em dezembro/2026", () => {
    expect(devePausar(antiga, new Set(), "2026-12-17")).toBe(false);
    expect(estadoRenovacao(antiga, false, "2026-12", "2026-12-17")).toBe("pendente");
  });
  it("janeiro/2027 já é cobrado", () => {
    expect(devePausar(antiga, new Set(), "2027-01-11")).toBe(true);
  });
});

describe("comprovante", () => {
  it("aceita vazio, PDF e imagem pequenos", () => {
    expect(validarComprovante(null)).toBeNull();
    expect(validarComprovante({ size: 0, type: "" })).toBeNull();
    expect(validarComprovante({ size: 1000, type: "application/pdf" })).toBeNull();
    expect(validarComprovante({ size: 1000, type: "image/jpeg" })).toBeNull();
  });
  it("recusa arquivo grande ou de outro tipo", () => {
    expect(validarComprovante({ size: 5 * 1024 * 1024, type: "image/png" })).toMatch(/3 MB/);
    expect(validarComprovante({ size: 1000, type: "application/zip" })).toMatch(/PDF/);
  });
});

describe("frequentaHorario", () => {
  it("sem escolha vai a todos; com escolha, só aos marcados", () => {
    expect(frequentaHorario([], "h1")).toBe(true);
    expect(frequentaHorario([{ horarioId: "h1" }], "h1")).toBe(true);
    expect(frequentaHorario([{ horarioId: "h1" }], "h2")).toBe(false);
  });
});
