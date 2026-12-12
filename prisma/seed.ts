import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '../src/shared/infra/prisma/gerado/client';

interface EtapaSeed {
  nome: string;
  executar: (prisma: PrismaClient) => Promise<void>;
}

const unidades: Prisma.UnidadeCreateInput[] = [
  {
    nome: 'Raízes do Nordeste - Boa Viagem',
    endereco: 'Av. Boa Viagem, 1000',
    cidade: 'Recife',
    uf: 'PE',
    horarioFuncionamento: 'Seg a Sáb 7h-20h; Dom 8h-14h',
    situacao: 'ABERTA',
  },
  {
    nome: 'Raízes do Nordeste - Aldeota',
    endereco: 'Rua Silva Paulet, 250',
    cidade: 'Fortaleza',
    uf: 'CE',
    horarioFuncionamento: 'Seg a Sex 7h-19h; Sáb 8h-13h',
    situacao: 'ABERTA',
  },
  {
    nome: 'Raízes do Nordeste - Pelourinho',
    endereco: 'Largo do Pelourinho, 12',
    cidade: 'Salvador',
    uf: 'BA',
    horarioFuncionamento: 'Ter a Dom 9h-18h',
    situacao: 'FECHADA',
  },
];

const etapas: EtapaSeed[] = [
  {
    nome: 'unidades',
    executar: async (prisma) => {
      for (const unidade of unidades) {
        const existente = await prisma.unidade.findFirst({
          where: { nome: unidade.nome },
        });

        if (!existente) {
          await prisma.unidade.create({ data: unidade });
        }
      }
    },
  },
];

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
