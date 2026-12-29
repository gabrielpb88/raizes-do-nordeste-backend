-- AlterEnum
ALTER TYPE "tipo_movimento_pontos" ADD VALUE 'ANONIMIZACAO';

-- AlterTable
ALTER TABLE "conta_fidelidade" ALTER COLUMN "cpf" DROP NOT NULL;

-- AlterTable
ALTER TABLE "usuario" ADD COLUMN     "anonimizado_em" TIMESTAMPTZ(3);

-- AlterCheckConstraint
ALTER TABLE "usuario" DROP CONSTRAINT "usuario_identificacao_por_perfil_check";
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_identificacao_por_perfil_check" CHECK (
    ("perfil" = 'CLIENTE' AND ("email" IS NOT NULL OR "anonimizado_em" IS NOT NULL) AND "matricula" IS NULL AND "unidade_id" IS NULL)
    OR ("perfil" = 'ADMIN' AND "email" IS NOT NULL AND "matricula" IS NULL AND "unidade_id" IS NULL)
    OR ("perfil" IN ('ATENDENTE', 'COZINHA', 'GERENTE') AND "matricula" IS NOT NULL AND "unidade_id" IS NOT NULL AND "email" IS NULL)
);

-- AddCheckConstraint
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_anonimizacao_check" CHECK (
    "anonimizado_em" IS NULL OR ("perfil" = 'CLIENTE' AND "email" IS NULL AND "ativo" = false)
);

-- AddCheckConstraint
ALTER TABLE "conta_fidelidade" ADD CONSTRAINT "conta_fidelidade_anonimizada_check" CHECK ("cpf" IS NOT NULL OR "saldo_pontos" = 0);

-- AlterCheckConstraint
ALTER TABLE "movimento_pontos" DROP CONSTRAINT "movimento_pontos_sinal_check";
ALTER TABLE "movimento_pontos" ADD CONSTRAINT "movimento_pontos_sinal_check" CHECK (
    ("tipo"::text = 'CREDITO' AND "pontos" > 0) OR
    ("tipo"::text IN ('RESGATE', 'ANONIMIZACAO') AND "pontos" < 0) OR
    ("tipo"::text = 'ESTORNO' AND "pontos" <> 0)
);
