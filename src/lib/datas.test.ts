import { describe, expect, it } from "vitest";
import { formatarData, formatarMes, inicioDoMesSeguinte, mesParaData, textoParaData } from "./datas";

describe("datas", () => {
  it("lê datas e recusa inválidas", () => {
    expect(textoParaData("2026-12-08")?.toISOString()).toBe("2026-12-08T00:00:00.000Z");
    expect(textoParaData("2026-02-30")).toBeNull();
    expect(textoParaData("08/12/2026")).toBeNull();
  });

  it("lê meses", () => {
    expect(mesParaData("2026-12")?.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(mesParaData("2026-13")).toBeNull();
  });

  it("formata", () => {
    const d = new Date("2026-12-08T00:00:00Z");
    expect(formatarData(d)).toBe("08/12/2026");
    expect(formatarMes(d)).toBe("dez/2026");
    expect(inicioDoMesSeguinte(d).toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });
});
