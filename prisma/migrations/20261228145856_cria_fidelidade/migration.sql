-- CreateEnum
CREATE TYPE "finalidade_consentimento" AS ENUM ('FIDELIDADE', 'CAMPANHAS');

-- CreateEnum
CREATE TYPE "tipo_movimento_pontos" AS ENUM ('CREDITO', 'RESGATE', 'ESTORNO');

-- CreateTable
CREATE TABLE "consentimento" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "finalidade" "finalidade_consentimento" NOT NULL,
    "concedido_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revogado_em" TIMESTAMPTZ(3),

    CONSTRAINT "consentimento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conta_fidelidade" (
    "usuario_id" INTEGER NOT NULL,
    "cpf" CHAR(11) NOT NULL,
    "saldo_pontos" INTEGER NOT NULL DEFAULT 0,
    "aderiu_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conta_fidelidade_pkey" PRIMARY KEY ("usuario_id")
);

-- CreateTable
CREATE TABLE "movimento_pontos" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "pedido_id" INTEGER,
    "tipo" "tipo_movimento_pontos" NOT NULL,
    "pontos" INTEGER NOT NULL,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimento_pontos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "consentimento_usuario_id_finalidade_idx" ON "consentimento"("usuario_id", "finalidade");

-- CreateIndex
CREATE UNIQUE INDEX "conta_fidelidade_cpf_key" ON "conta_fidelidade"("cpf");

-- CreateIndex
CREATE INDEX "movimento_pontos_usuario_id_criado_em_idx" ON "movimento_pontos"("usuario_id", "criado_em");

-- CreateIndex
CREATE INDEX "movimento_pontos_pedido_id_idx" ON "movimento_pontos"("pedido_id");

-- AddForeignKey
ALTER TABLE "consentimento" ADD CONSTRAINT "consentimento_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conta_fidelidade" ADD CONSTRAINT "conta_fidelidade_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimento_pontos" ADD CONSTRAINT "movimento_pontos_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "conta_fidelidade"("usuario_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimento_pontos" ADD CONSTRAINT "movimento_pontos_pedido_id_fkey" FOREIGN KEY ("pedido_id") REFERENCES "pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddCheckConstraint
ALTER TABLE "consentimento" ADD CONSTRAINT "consentimento_revogacao_check" CHECK ("revogado_em" IS NULL OR "revogado_em" >= "concedido_em");

-- AddCheckConstraint
ALTER TABLE "conta_fidelidade" ADD CONSTRAINT "conta_fidelidade_cpf_check" CHECK ("cpf" ~ '^[0-9]{11}$');

-- AddCheckConstraint
ALTER TABLE "conta_fidelidade" ADD CONSTRAINT "conta_fidelidade_saldo_pontos_check" CHECK ("saldo_pontos" >= 0);

-- AddCheckConstraint
ALTER TABLE "movimento_pontos" ADD CONSTRAINT "movimento_pontos_sinal_check" CHECK (
    ("tipo" = 'CREDITO' AND "pontos" > 0) OR
    ("tipo" = 'RESGATE' AND "pontos" < 0) OR
    ("tipo" = 'ESTORNO' AND "pontos" <> 0)
);
