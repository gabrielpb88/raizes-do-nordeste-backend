import { Injectable } from '@nestjs/common';
import { UnitOfWork } from '../../app/unit-of-work';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaUnitOfWork extends UnitOfWork {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  execute<T>(trabalho: () => Promise<T>): Promise<T> {
    return this.prisma.inTransaction(trabalho);
  }
}
