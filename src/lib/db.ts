import { PrismaClient } from "@prisma/client";

const global = globalThis as unknown as { prisma?: PrismaClient };

/**
 * No ambiente de teste (Preview / staging) a Vercel fornece o banco de teste
 * como STAGING_DATABASE_URL. Ele tem prioridade, para que o teste nunca use
 * os dados reais. Em produção essa variável não existe.
 */
const url = process.env.STAGING_DATABASE_URL || process.env.DATABASE_URL;

export const db = global.prisma ?? new PrismaClient({ datasourceUrl: url });

if (process.env.NODE_ENV !== "production") global.prisma = db;
