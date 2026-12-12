-- CreateEnum
CREATE TYPE "situacao_unidade" AS ENUM ('ABERTA', 'FECHADA');

-- CreateTable
CREATE TABLE "unidade" (
    "id" SERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "endereco" VARCHAR(200) NOT NULL,
    "cidade" VARCHAR(100) NOT NULL,
    "uf" CHAR(2) NOT NULL,
    "horario_funcionamento" TEXT NOT NULL,
    "situacao" "situacao_unidade" NOT NULL DEFAULT 'FECHADA',
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "unidade_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "unidade_situacao_idx" ON "unidade"("situacao");

-- AddCheckConstraint
ALTER TABLE "unidade" ADD CONSTRAINT "unidade_uf_check" CHECK ("uf" ~ '^[A-Z]{2}$');
