import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { VariaveisAmbiente } from '../configuracao/variaveis-ambiente';
import { Prisma, PrismaClient } from './gerado/client';

export type ClientePrisma = Prisma.TransactionClient;

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly transacaoAtual = new AsyncLocalStorage<ClientePrisma>();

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

  get cliente(): ClientePrisma {
    return this.transacaoAtual.getStore() ?? this;
  }

  async emTransacao<T>(trabalho: () => Promise<T>): Promise<T> {
    if (this.transacaoAtual.getStore()) {
      return trabalho();
    }

    return this.$transaction((transacao) =>
      this.transacaoAtual.run(transacao, trabalho),
    );
  }
}
