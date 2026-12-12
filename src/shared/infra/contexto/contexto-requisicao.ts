import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';

interface DadosContexto {
  requestId: string;
}

@Injectable()
export class ContextoRequisicao {
  private readonly armazenamento = new AsyncLocalStorage<DadosContexto>();

  executar<T>(dados: DadosContexto, trabalho: () => T): T {
    return this.armazenamento.run(dados, trabalho);
  }

  get requestId(): string | undefined {
    return this.armazenamento.getStore()?.requestId;
  }
}
