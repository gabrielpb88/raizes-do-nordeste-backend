import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { VariaveisAmbiente } from '../configuracao/variaveis-ambiente';
import { Prisma, PrismaClient } from './gerado/client';

export type TransactionClient = Prisma.TransactionClient;

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly currentTransaction =
    new AsyncLocalStorage<TransactionClient>();

  private readonly rootClient: TransactionClient = this;

  constructor(configuracao: ConfigService<VariaveisAmbiente, true>) {
    super({
      adapter: new PrismaPg({
        connectionString: configuracao.get('DATABASE_URL', { infer: true }),
      }),
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  get client(): TransactionClient {
    return this.currentTransaction.getStore() ?? this.rootClient;
  }

  async inTransaction<T>(trabalho: () => Promise<T>): Promise<T> {
    if (this.currentTransaction.getStore()) {
      return trabalho();
    }

    return this.$transaction((transacao) =>
      this.currentTransaction.run(transacao, trabalho),
    );
  }
}
