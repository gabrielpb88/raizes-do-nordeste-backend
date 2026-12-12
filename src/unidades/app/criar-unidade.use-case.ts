import { Injectable } from '@nestjs/common';
import { DadosCadastraisUnidade, Unidade } from '../domain/unidade';
import { UnidadeRepository } from '../domain/unidade.repository';

@Injectable()
export class CriarUnidadeUseCase {
  constructor(private readonly unidades: UnidadeRepository) {}

  executar(dados: DadosCadastraisUnidade): Promise<Unidade> {
    return this.unidades.salvar(Unidade.criar(dados));
  }
}
