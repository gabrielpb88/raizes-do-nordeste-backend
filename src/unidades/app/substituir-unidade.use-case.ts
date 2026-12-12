import { Injectable } from '@nestjs/common';
import { DadosCadastraisUnidade, Unidade } from '../domain/unidade';
import { UnidadeRepository } from '../domain/unidade.repository';
import { BuscarUnidadeUseCase } from './buscar-unidade.use-case';

@Injectable()
export class SubstituirUnidadeUseCase {
  constructor(
    private readonly unidades: UnidadeRepository,
    private readonly buscarUnidade: BuscarUnidadeUseCase,
  ) {}

  async executar(id: number, dados: DadosCadastraisUnidade): Promise<Unidade> {
    const unidade = await this.buscarUnidade.executar(id);
    unidade.substituirDadosCadastrais(dados);

    return this.unidades.salvar(unidade);
  }
}
