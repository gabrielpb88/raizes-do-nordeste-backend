-- CreateEnum
CREATE TYPE "perfil" AS ENUM ('CLIENTE', 'ATENDENTE', 'COZINHA', 'GERENTE', 'ADMIN');

-- CreateTable
CREATE TABLE "usuario" (
    "id" SERIAL NOT NULL,
    "unidade_id" INTEGER,
    "nome" VARCHAR(100) NOT NULL,
    "email" VARCHAR(254),
    "matricula" CHAR(4),
    "senha_hash" VARCHAR(255) NOT NULL,
    "perfil" "perfil" NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuario_email_key" ON "usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "usuario_matricula_key" ON "usuario"("matricula");

-- CreateIndex
CREATE INDEX "usuario_unidade_id_perfil_idx" ON "usuario"("unidade_id", "perfil");

-- AddForeignKey
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_unidade_id_fkey" FOREIGN KEY ("unidade_id") REFERENCES "unidade"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddCheckConstraint
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_identificacao_por_perfil_check" CHECK (
    ("perfil" IN ('CLIENTE', 'ADMIN') AND "email" IS NOT NULL AND "matricula" IS NULL AND "unidade_id" IS NULL)
    OR ("perfil" IN ('ATENDENTE', 'COZINHA', 'GERENTE') AND "matricula" IS NOT NULL AND "unidade_id" IS NOT NULL AND "email" IS NULL)
);

-- AddCheckConstraint
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_matricula_check" CHECK ("matricula" ~ '^[0-9]{4}$');

-- AddCheckConstraint
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_email_minusculo_check" CHECK ("email" = lower("email"));
