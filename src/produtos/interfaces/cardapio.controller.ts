import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { EnumPerfil } from '../../shared/domain/perfil';
import type { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { AlterarAtivoDto } from '../../shared/interfaces/alterar-ativo.dto';
import { Autenticado } from '../../shared/interfaces/auth/autenticado.decorator';
import { Publica } from '../../shared/interfaces/auth/publica.decorator';
import { UsuarioLogado } from '../../shared/interfaces/auth/usuario-logado.decorator';
import { RespostaErroDto } from '../../shared/interfaces/erros/resposta-erro.dto';
import { ParseIdPipe } from '../../shared/interfaces/validacao/parse-id.pipe';
import { AlterarAtivoProdutoNaUnidadeUseCase } from '../app/alterar-ativo-produto-na-unidade.use-case';
import { ConsultarCardapioUseCase } from '../app/consultar-cardapio.use-case';
import { ConsultarCardapioDto } from './consultar-cardapio.dto';
import { CardapioPaginadoDto, ItemCardapioDto } from './item-cardapio.dto';
import { ProdutoNaUnidadeDto } from './produto-na-unidade.dto';

@ApiTags('cardapio')
@ApiUnprocessableEntityResponse({
  type: RespostaErroDto,
  description: 'Dados da requisição inválidos (VALIDATION_ERROR)',
})
@ApiParam({ name: 'unidadeId', type: Number, example: 1 })
@Controller('unidades/:unidadeId')
export class CardapioController {
  constructor(
    private readonly consultarCardapio: ConsultarCardapioUseCase,
    private readonly alterarAtivoProdutoNaUnidade: AlterarAtivoProdutoNaUnidadeUseCase,
  ) {}

  @Get('cardapio')
  @Publica()
  @ApiOperation({
    summary: 'Consulta o cardápio de uma unidade',
    description:
      'Rota pública e paginada, ordenada por categoria e nome. Traz só os produtos ativos na rede, de categoria ativa e ativos na unidade (RN03). Item esgotado aparece com disponivel false.',
  })
  @ApiOkResponse({ type: CardapioPaginadoDto })
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description: 'Unidade não encontrada (UNIDADE_NAO_ENCONTRADA)',
  })
  async consultar(
    @Param('unidadeId', ParseIdPipe) unidadeId: number,
    @Query() consulta: ConsultarCardapioDto,
  ): Promise<CardapioPaginadoDto> {
    const resultado = await this.consultarCardapio.executar(
      unidadeId,
      { categoriaId: consulta.categoriaId },
      consulta.paraPaginacao(),
    );

    return {
      ...resultado,
      itens: resultado.itens.map((item) => ItemCardapioDto.deItem(item)),
    };
  }

  @Patch('produtos/:produtoId/ativo')
  @Autenticado(EnumPerfil.ADMIN, EnumPerfil.GERENTE)
  @ApiOperation({
    summary: 'Ativa ou desativa um produto no cardápio da unidade',
    description:
      'ADMIN altera qualquer unidade; GERENTE, só a própria (RN12). O item só aparece no cardápio se o produto e a categoria também estiverem ativos na rede.',
  })
  @ApiParam({ name: 'produtoId', type: Number, example: 1 })
  @ApiOkResponse({ type: ProdutoNaUnidadeDto })
  @ApiBadRequestResponse({
    type: RespostaErroDto,
    description: 'Corpo da requisição não é um JSON válido (BAD_REQUEST)',
  })
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description: 'Unidade ou produto não encontrados (UNIDADE_NAO_ENCONTRADA, PRODUTO_NAO_ENCONTRADO)',
  })
  async alterarAtivo(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Param('unidadeId', ParseIdPipe) unidadeId: number,
    @Param('produtoId', ParseIdPipe) produtoId: number,
    @Body() dados: AlterarAtivoDto,
  ): Promise<ProdutoNaUnidadeDto> {
    return ProdutoNaUnidadeDto.deProdutoUnidade(
      await this.alterarAtivoProdutoNaUnidade.executar(usuario, unidadeId, produtoId, dados.ativo),
    );
  }
}
