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

interface CategoriaSeed {
  nome: string;
  ativo: boolean;
}

interface ProdutoSeed {
  categoria: string;
  nome: string;
  descricao: string;
  preco: string;
  ativo?: boolean;
}

interface CardapioSeed {
  unidade: string;
  produtos: string[];
  inativos?: string[];
  esgotados?: string[];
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
const PELOURINHO = 'Raízes do Nordeste - Pelourinho';

const usuarios: UsuarioSeed[] = [
  {
    nome: 'Administração da Matriz',
    perfil: 'ADMIN',
    email: 'admin@raizes.com.br',
  },
  {
    nome: 'Maria da Silva',
    perfil: 'CLIENTE',
    email: 'maria.silva@email.com.br',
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

const categorias: CategoriaSeed[] = [
  { nome: 'Cuscuz', ativo: true },
  { nome: 'Tapiocas', ativo: true },
  { nome: 'Pratos regionais', ativo: true },
  { nome: 'Bebidas', ativo: true },
  { nome: 'Doces', ativo: true },
  { nome: 'Juninos', ativo: false },
];

const produtos: ProdutoSeed[] = [
  {
    categoria: 'Cuscuz',
    nome: 'Cuscuz com queijo coalho',
    descricao: 'Cuscuz de milho com queijo coalho na chapa e manteiga da terra.',
    preco: '14.90',
  },
  {
    categoria: 'Cuscuz',
    nome: 'Cuscuz com ovo',
    descricao: 'Cuscuz de milho com ovo frito e manteiga da terra.',
    preco: '12.90',
  },
  {
    categoria: 'Tapiocas',
    nome: 'Tapioca de carne de sol com queijo coalho',
    descricao: 'Tapioca recheada com carne de sol desfiada e queijo coalho.',
    preco: '21.90',
  },
  {
    categoria: 'Tapiocas',
    nome: 'Tapioca de queijo coalho',
    descricao: 'Tapioca recheada com queijo coalho e manteiga da terra.',
    preco: '11.90',
  },
  {
    categoria: 'Pratos regionais',
    nome: 'Baião de dois',
    descricao: 'Arroz, feijão-verde, queijo coalho e carne de sol, servido com manteiga da terra.',
    preco: '32.90',
  },
  {
    categoria: 'Pratos regionais',
    nome: 'Carne de sol com macaxeira',
    descricao: 'Carne de sol na manteiga da terra com macaxeira cozida.',
    preco: '38.90',
  },
  {
    categoria: 'Pratos regionais',
    nome: 'Arroz Maria Isabel',
    descricao: 'Arroz com carne de sol picada, receita típica do Piauí.',
    preco: '29.90',
    ativo: false,
  },
  {
    categoria: 'Pratos regionais',
    nome: 'Acarajé',
    descricao: 'Bolinho de feijão-fradinho frito no azeite de dendê, com vatapá, caruru e camarão seco.',
    preco: '18.90',
  },
  {
    categoria: 'Bebidas',
    nome: 'Café coado',
    descricao: 'Café coado na hora.',
    preco: '5.90',
  },
  {
    categoria: 'Bebidas',
    nome: 'Caldo de cana',
    descricao: 'Caldo de cana moído na hora, 400 ml.',
    preco: '8.90',
  },
  {
    categoria: 'Doces',
    nome: 'Bolo de rolo',
    descricao: 'Fatia de bolo de rolo pernambucano, de massa fina enrolada com goiabada.',
    preco: '9.90',
  },
  {
    categoria: 'Doces',
    nome: 'Cocada',
    descricao: 'Cocada de coco queimado.',
    preco: '6.90',
  },
  {
    categoria: 'Juninos',
    nome: 'Pamonha',
    descricao: 'Pamonha de milho verde cozida na palha.',
    preco: '9.90',
  },
  {
    categoria: 'Juninos',
    nome: 'Pé de moleque',
    descricao: 'Doce de rapadura com castanha de caju.',
    preco: '7.90',
  },
];

const SALDO_INICIAL = 30;
const todosOsProdutos = produtos.map((produto) => produto.nome);

const cardapios: CardapioSeed[] = [
  {
    unidade: BOA_VIAGEM,
    produtos: todosOsProdutos.filter((nome) => nome !== 'Acarajé'),
    esgotados: ['Cocada'],
  },
  {
    unidade: ALDEOTA,
    produtos: todosOsProdutos.filter((nome) => !['Acarajé', 'Bolo de rolo'].includes(nome)),
    inativos: ['Carne de sol com macaxeira'],
  },
  {
    unidade: PELOURINHO,
    produtos: [
      'Acarajé',
      'Cuscuz com queijo coalho',
      'Tapioca de carne de sol com queijo coalho',
      'Café coado',
      'Caldo de cana',
      'Cocada',
    ],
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
          where: usuario.email ? { email: usuario.email } : { matricula: usuario.matricula },
          create: dados,
          update: dados,
        });
      }
    },
  },
  {
    nome: 'categorias e produtos',
    executar: async (prisma) => {
      for (const categoria of categorias) {
        await prisma.categoria.upsert({
          where: { nome: categoria.nome },
          create: categoria,
          update: {},
        });
      }

      for (const produto of produtos) {
        const existente = await prisma.produto.findFirst({
          where: { nome: produto.nome },
        });

        if (!existente) {
          const categoria = await prisma.categoria.findUniqueOrThrow({
            where: { nome: produto.categoria },
          });
          await prisma.produto.create({
            data: {
              categoriaId: categoria.id,
              nome: produto.nome,
              descricao: produto.descricao,
              preco: produto.preco,
              ativo: produto.ativo ?? true,
            },
          });
        }
      }
    },
  },
  {
    nome: 'cardápio das unidades',
    executar: async (prisma) => {
      for (const cardapio of cardapios) {
        const unidade = await prisma.unidade.findFirstOrThrow({
          where: { nome: cardapio.unidade },
        });

        for (const nome of cardapio.produtos) {
          const produto = await prisma.produto.findFirstOrThrow({
            where: { nome },
          });

          await prisma.produtoUnidade.upsert({
            where: {
              unidadeId_produtoId: {
                unidadeId: unidade.id,
                produtoId: produto.id,
              },
            },
            create: {
              unidadeId: unidade.id,
              produtoId: produto.id,
              ativo: !cardapio.inativos?.includes(nome),
              saldo: cardapio.esgotados?.includes(nome) ? 0 : SALDO_INICIAL,
            },
            update: {},
          });
        }
      }
    },
  },
  {
    nome: 'entradas iniciais de estoque',
    executar: async (prisma) => {
      const semHistorico = await prisma.produtoUnidade.findMany({
        where: { saldo: { gt: 0 }, movimentacoes: { none: {} } },
      });

      await prisma.movimentacaoEstoque.createMany({
        data: semHistorico.map(({ unidadeId, produtoId, saldo }) => ({
          unidadeId,
          produtoId,
          tipo: 'ENTRADA' as const,
          quantidade: saldo,
          usuarioId: null,
        })),
      });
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
