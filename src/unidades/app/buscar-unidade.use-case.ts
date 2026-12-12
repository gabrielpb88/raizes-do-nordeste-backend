import { Injectable } from '@nestjs/common';
import { Unidade } from '../domain/unidade';
import { UnidadeNaoEncontrada } from '../domain/unidade-nao-encontrada.error';
import { UnidadeRepository } from '../domain/unidade.repository';

@Injectable()
export class BuscarUnidadeUseCase {
  constructor(private readonly unidades: UnidadeRepository) {}

  async executar(id: number): Promise<Unidade> {
    const unidade = await this.unidades.buscarPorId(id);

    if (!unidade) {
      throw new UnidadeNaoEncontrada(id);
    }

    return unidade;
  }
}
