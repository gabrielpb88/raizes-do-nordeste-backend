import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { UnidadeDeTrabalho } from '../src/shared/app/unidade-de-trabalho';
import { PrismaService } from '../src/shared/infra/prisma/prisma.service';

describe('UnidadeDeTrabalho com Prisma (e2e)', () => {
  let prisma: PrismaService;
  let unidadeDeTrabalho: UnidadeDeTrabalho;

  const contarRegistros = async (): Promise<number> => {
    const [{ total }] = await prisma.$queryRawUnsafe<{ total: number }[]>(
      'SELECT COUNT(*)::int AS total FROM teste_unidade_de_trabalho',
    );
    return total;
  };

  const inserir = (valor: string) =>
    prisma.cliente.$executeRawUnsafe(
      'INSERT INTO teste_unidade_de_trabalho (valor) VALUES ($1)',
      valor,
    );

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    await moduleRef.init();

    prisma = moduleRef.get(PrismaService);
    unidadeDeTrabalho = moduleRef.get(UnidadeDeTrabalho);

    await prisma.$executeRawUnsafe(
      'CREATE TABLE IF NOT EXISTS teste_unidade_de_trabalho (id SERIAL PRIMARY KEY, valor TEXT NOT NULL)',
    );
  });

  beforeEach(async () => {
    await prisma.$executeRawUnsafe('TRUNCATE teste_unidade_de_trabalho');
  });

  afterAll(async () => {
    await prisma.$executeRawUnsafe(
      'DROP TABLE IF EXISTS teste_unidade_de_trabalho',
    );
    await prisma.$disconnect();
  });

  it('grava todas as operações quando o trabalho termina sem erro', async () => {
    await unidadeDeTrabalho.executar(async () => {
      await inserir('pedido');
      await inserir('baixa de estoque');
    });

    expect(await contarRegistros()).toBe(2);
  });

  it('desfaz todas as operações quando o trabalho lança um erro', async () => {
    await expect(
      unidadeDeTrabalho.executar(async () => {
        await inserir('pedido');
        throw new Error('estoque insuficiente');
      }),
    ).rejects.toThrow('estoque insuficiente');

    expect(await contarRegistros()).toBe(0);
  });

  it('reaproveita a transação atual em uma chamada aninhada', async () => {
    await expect(
      unidadeDeTrabalho.executar(async () => {
        await inserir('externo');
        await unidadeDeTrabalho.executar(() => inserir('interno'));
        throw new Error('falha depois do trabalho aninhado');
      }),
    ).rejects.toThrow();

    expect(await contarRegistros()).toBe(0);
  });

  it('devolve o valor produzido pelo trabalho', async () => {
    const resultado = await unidadeDeTrabalho.executar(() =>
      Promise.resolve(42),
    );

    expect(resultado).toBe(42);
  });
});
