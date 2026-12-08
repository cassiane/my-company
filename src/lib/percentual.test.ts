import { describe, expect, it } from "vitest";
import { formatarPercentual, lerPercentual } from "./percentual";

describe("lerPercentual", () => {
  it("entende os formatos comuns", () => {
    expect(lerPercentual("40")).toBe(40);
    expect(lerPercentual("33,33")).toBe(33.33);
    expect(lerPercentual("33.33")).toBe(33.33);
    expect(lerPercentual("12,5 %")).toBe(12.5);
  });
  it("recusa inválidos", () => {
    for (const t of ["", "abc", "-5", "10,555", "1000"]) expect(lerPercentual(t)).toBeNull();
  });
  it("formata", () => {
    expect(formatarPercentual(33.33)).toBe("33,33%");
    expect(formatarPercentual(40)).toBe("40%");
  });
});
