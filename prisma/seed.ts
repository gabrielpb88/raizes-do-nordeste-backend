import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/shared/infra/prisma/gerado/client';

interface EtapaSeed {
  nome: string;
  executar: (prisma: PrismaClient) => Promise<void>;
}

const etapas: EtapaSeed[] = [];

async function main(): Promise<void> {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });

  try {
    if (etapas.length === 0) {
      console.log('Seed: nenhuma etapa cadastrada ainda.');
    }

    for (const etapa of etapas) {
      console.log(`Seed: ${etapa.nome}...`);
      await etapa.executar(prisma);
    }

    console.log('Seed concluído.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((erro: unknown) => {
  console.error('Falha no seed:', erro);
  process.exit(1);
});
