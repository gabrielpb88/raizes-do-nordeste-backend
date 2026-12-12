import { Injectable } from '@nestjs/common';
import { UnidadeDeTrabalho } from '../../app/unidade-de-trabalho';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaUnidadeDeTrabalho extends UnidadeDeTrabalho {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  executar<T>(trabalho: () => Promise<T>): Promise<T> {
    return this.prisma.emTransacao(trabalho);
  }
}
