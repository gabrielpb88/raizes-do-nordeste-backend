import { Injectable } from '@nestjs/common';
import {
  montarResultadoPaginado,
  Paginacao,
  ResultadoPaginado,
} from '../../shared/app/paginacao';
import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { garantirAcessoAUnidade } from '../../shared/domain/escopo-unidade';
import { PerfilFuncionario } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { perfisGerenciadosPor } from '../domain/gestao-funcionarios';
import { Usuario } from '../domain/usuario';
import { UsuarioRepository } from '../domain/usuario.repository';

export interface FiltroListagemFuncionarios {
  perfil?: PerfilFuncionario;
  unidadeId?: number;
  ativo?: boolean;
}

@Injectable()
export class ListarFuncionariosUseCase {
  constructor(private readonly usuarios: UsuarioRepository) {}

  async executar(
    ator: UsuarioAutenticado,
    filtro: FiltroListagemFuncionarios,
    paginacao: Paginacao,
  ): Promise<ResultadoPaginado<Usuario>> {
    const gerenciados = perfisGerenciadosPor(ator);

    if (
      gerenciados.length === 0 ||
      (filtro.perfil && !gerenciados.includes(filtro.perfil))
    ) {
      throw new AcessoNegado(
        'Perfil sem permissão para listar estes funcionários.',
      );
    }

    if (filtro.unidadeId !== undefined) {
      garantirAcessoAUnidade(ator, filtro.unidadeId);
    }

    const { itens, total } = await this.usuarios.listarFuncionarios(
      {
        perfis: filtro.perfil ? [filtro.perfil] : gerenciados,
        unidadeId:
          ator.perfil === 'ADMIN'
            ? filtro.unidadeId
            : (ator.unidadeId ?? undefined),
        ativo: filtro.ativo,
      },
      paginacao,
    );

    return montarResultadoPaginado(itens, total, paginacao);
  }
}
