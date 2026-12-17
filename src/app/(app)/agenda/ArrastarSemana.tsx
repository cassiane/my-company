"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Box from "@mui/material/Box";

/** Distância mínima (px) para o arraste contar como troca de semana. */
const LIMITE = 50;

/**
 * Faixa dos dias da semana: segurar e arrastar para o lado troca de semana
 * (para a esquerda vai para a próxima, para a direita volta para a anterior).
 * Funciona com o dedo e com o mouse. Um toque simples continua abrindo o dia.
 */
export default function ArrastarSemana({
  anterior,
  proxima,
  children,
}: {
  anterior: string;
  proxima: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const inicio = useRef<{ x: number; y: number } | null>(null);
  const arrastou = useRef(false);
  const [deslocamento, setDeslocamento] = useState(0);

  function soltar(x: number) {
    if (!inicio.current) return;
    const dx = x - inicio.current.x;
    inicio.current = null;
    setDeslocamento(0);
    if (Math.abs(dx) >= LIMITE) router.push(dx < 0 ? proxima : anterior);
  }

  return (
    <Box
      data-testid="faixa-dias"
      onPointerDown={(e) => {
        inicio.current = { x: e.clientX, y: e.clientY };
        arrastou.current = false;
      }}
      onPointerMove={(e) => {
        if (!inicio.current) return;
        const dx = e.clientX - inicio.current.x;
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - inicio.current.y)) {
          arrastou.current = true;
          setDeslocamento(Math.max(-80, Math.min(80, dx)));
        }
      }}
      onPointerUp={(e) => soltar(e.clientX)}
      onPointerCancel={() => {
        inicio.current = null;
        setDeslocamento(0);
      }}
      onPointerLeave={(e) => {
        if (inicio.current && arrastou.current) soltar(e.clientX);
      }}
      onClickCapture={(e) => {
        // Depois de um arraste, o clique não abre o dia.
        if (arrastou.current) {
          e.preventDefault();
          e.stopPropagation();
          arrastou.current = false;
        }
      }}
      onDragStart={(e) => e.preventDefault()}
      sx={{
        touchAction: "pan-y",
        userSelect: "none",
        cursor: "grab",
        "&:active": { cursor: "grabbing" },
        transform: `translateX(${deslocamento}px)`,
        transition: deslocamento === 0 ? "transform 150ms ease-out" : "none",
      }}
    >
      {children}
    </Box>
  );
}
