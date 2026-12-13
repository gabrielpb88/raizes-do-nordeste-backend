import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
import { Prisma, PrismaClient } from '../src/shared/infra/prisma/gerado/client';

export const SENHA_DEMONSTRACAO = 'Raizes@Nordeste';

interface UsuarioSeed {
  nome: string;
  perfil: 'CLIENTE' | 'ADMIN' | 'ATENDENTE' | 'COZINHA' | 'GERENTE';
  email?: string;
  matricula?: string;
  unidade?: string;
}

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

const BOA_VIAGEM = 'Raízes do Nordeste - Boa Viagem';
const ALDEOTA = 'Raízes do Nordeste - Aldeota';

const usuarios: UsuarioSeed[] = [
  {
    nome: 'Administração da Matriz',
    perfil: 'ADMIN',
    email: 'admin@raizesdonordeste.example',
  },
  {
    nome: 'Maria da Silva',
    perfil: 'CLIENTE',
    email: 'maria.silva@email.example',
  },
  {
    nome: 'Joana Gerente',
    perfil: 'GERENTE',
    matricula: '1001',
    unidade: BOA_VIAGEM,
  },
  {
    nome: 'Pedro Atendente',
    perfil: 'ATENDENTE',
    matricula: '1002',
    unidade: BOA_VIAGEM,
  },
  {
    nome: 'Severina Cozinha',
    perfil: 'COZINHA',
    matricula: '1003',
    unidade: BOA_VIAGEM,
  },
  {
    nome: 'Carlos Gerente',
    perfil: 'GERENTE',
    matricula: '2001',
    unidade: ALDEOTA,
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
  {
    nome: 'usuários (um por perfil)',
    executar: async (prisma) => {
      const senhaHash = await argon2.hash(SENHA_DEMONSTRACAO, {
        type: argon2.argon2id,
      });

      for (const usuario of usuarios) {
        const unidade = usuario.unidade
          ? await prisma.unidade.findFirstOrThrow({
              where: { nome: usuario.unidade },
            })
          : null;
        const dados = {
          nome: usuario.nome,
          perfil: usuario.perfil,
          email: usuario.email ?? null,
          matricula: usuario.matricula ?? null,
          unidadeId: unidade?.id ?? null,
          senhaHash,
          ativo: true,
        };

        await prisma.usuario.upsert({
          where: usuario.email
            ? { email: usuario.email }
            : { matricula: usuario.matricula },
          create: dados,
          update: dados,
        });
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
