-- A mensalidade passa a ser da turma, não do aluno.
ALTER TABLE "Turma" ADD COLUMN "mensalidadeCentavos" INTEGER;

-- Leva o valor que já existia nos alunos para a turma: o valor mais comum
-- entre os alunos matriculados (no empate, o maior).
UPDATE "Turma" t
SET "mensalidadeCentavos" = v."valor"
FROM (
  SELECT DISTINCT ON (m."turmaId") m."turmaId", a."mensalidadeCentavos" AS "valor"
  FROM "Matricula" m
  JOIN "Aluno" a ON a."id" = m."alunoId"
  WHERE a."mensalidadeCentavos" IS NOT NULL
  GROUP BY m."turmaId", a."mensalidadeCentavos"
  ORDER BY m."turmaId", COUNT(*) DESC, a."mensalidadeCentavos" DESC
) v
WHERE v."turmaId" = t."id";

ALTER TABLE "Aluno" DROP COLUMN "mensalidadeCentavos";
