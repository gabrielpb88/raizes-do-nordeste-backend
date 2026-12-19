import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { AlterarAtivoDto } from '../../shared/interfaces/alterar-ativo.dto';
import { Autenticado } from '../../shared/interfaces/auth/autenticado.decorator';
import { Publica } from '../../shared/interfaces/auth/publica.decorator';
import { RespostaErroDto } from '../../shared/interfaces/erros/resposta-erro.dto';
import { ParseIdPipe } from '../../shared/interfaces/validacao/parse-id.pipe';
import { AlterarAtivoProdutoUseCase } from '../app/alterar-ativo-produto.use-case';
import { BuscarProdutoUseCase } from '../app/buscar-produto.use-case';
import { CriarProdutoUseCase } from '../app/criar-produto.use-case';
import { ListarProdutosUseCase } from '../app/listar-produtos.use-case';
import { SubstituirProdutoUseCase } from '../app/substituir-produto.use-case';
import { DadosProdutoDto } from './dados-produto.dto';
import { ListarProdutosDto } from './listar-produtos.dto';
import { ProdutoDto, ProdutosPaginadosDto } from './produto.dto';

const PRODUTO_NAO_ENCONTRADO = {
  type: RespostaErroDto,
  description: 'Produto não encontrado (PRODUTO_NAO_ENCONTRADO)',
};

const CATEGORIA_INATIVA = {
  type: RespostaErroDto,
  description:
    'A categoria está inativa e não recebe produtos (CATEGORIA_INATIVA)',
};

const JSON_INVALIDO = {
  type: RespostaErroDto,
  description: 'Corpo da requisição não é um JSON válido (BAD_REQUEST)',
};

@ApiTags('produtos')
@ApiUnprocessableEntityResponse({
  type: RespostaErroDto,
  description: 'Dados da requisição inválidos (VALIDATION_ERROR)',
})
@Controller('produtos')
export class ProdutosController {
  constructor(
    private readonly listarProdutos: ListarProdutosUseCase,
    private readonly buscarProduto: BuscarProdutoUseCase,
    private readonly criarProduto: CriarProdutoUseCase,
    private readonly substituirProduto: SubstituirProdutoUseCase,
    private readonly alterarAtivoProduto: AlterarAtivoProdutoUseCase,
  ) {}

  @Get()
  @Publica()
  @ApiOperation({
    summary: 'Lista o catálogo de produtos da rede',
    description:
      'Rota pública, paginada e com filtros opcionais por categoria e ativo. O cardápio de cada unidade fica em GET /unidades/{unidadeId}/cardapio.',
  })
  @ApiOkResponse({ type: ProdutosPaginadosDto })
  async listar(
    @Query() consulta: ListarProdutosDto,
  ): Promise<ProdutosPaginadosDto> {
    const resultado = await this.listarProdutos.executar(
      { categoriaId: consulta.categoriaId, ativo: consulta.ativo },
      consulta.paraPaginacao(),
    );

    return {
      ...resultado,
      itens: resultado.itens.map((produto) => ProdutoDto.deProduto(produto)),
    };
  }

  @Get(':id')
  @Publica()
  @ApiOperation({
    summary: 'Consulta um produto',
    description: 'Rota pública.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ type: ProdutoDto })
  @ApiNotFoundResponse(PRODUTO_NAO_ENCONTRADO)
  async buscar(@Param('id', ParseIdPipe) id: number): Promise<ProdutoDto> {
    return ProdutoDto.deProduto(await this.buscarProduto.executar(id));
  }

  @Post()
  @Autenticado('ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Cadastra um produto',
    description:
      'Somente ADMIN. O preço é único na rede. O produto nasce ativo na rede, mas só entra no cardápio da unidade que o ativar.',
  })
  @ApiCreatedResponse({ type: ProdutoDto })
  @ApiBadRequestResponse(JSON_INVALIDO)
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description: 'Categoria não encontrada (CATEGORIA_NAO_ENCONTRADA)',
  })
  @ApiConflictResponse(CATEGORIA_INATIVA)
  async criar(@Body() dados: DadosProdutoDto): Promise<ProdutoDto> {
    return ProdutoDto.deProduto(
      await this.criarProduto.executar(dados.paraDadosCadastrais()),
    );
  }

  @Put(':id')
  @Autenticado('ADMIN')
  @ApiOperation({
    summary: 'Substitui os dados cadastrais de um produto',
    description:
      'Somente ADMIN. Todos os campos são obrigatórios. A situação ativa não é alterada por esta rota. O produto só pode ser movido para uma categoria ativa.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ type: ProdutoDto })
  @ApiBadRequestResponse(JSON_INVALIDO)
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description:
      'Produto ou categoria não encontrados (PRODUTO_NAO_ENCONTRADO, CATEGORIA_NAO_ENCONTRADA)',
  })
  @ApiConflictResponse(CATEGORIA_INATIVA)
  async substituir(
    @Param('id', ParseIdPipe) id: number,
    @Body() dados: DadosProdutoDto,
  ): Promise<ProdutoDto> {
    return ProdutoDto.deProduto(
      await this.substituirProduto.executar(id, dados.paraDadosCadastrais()),
    );
  }

  @Patch(':id/ativo')
  @Autenticado('ADMIN')
  @ApiOperation({
    summary: 'Ativa ou inativa um produto na rede',
    description:
      'Somente ADMIN. Produto inativo (por exemplo, fora de época) sai do cardápio de todas as unidades, sem ser excluído.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ type: ProdutoDto })
  @ApiBadRequestResponse(JSON_INVALIDO)
  @ApiNotFoundResponse(PRODUTO_NAO_ENCONTRADO)
  async alterarAtivo(
    @Param('id', ParseIdPipe) id: number,
    @Body() dados: AlterarAtivoDto,
  ): Promise<ProdutoDto> {
    return ProdutoDto.deProduto(
      await this.alterarAtivoProduto.executar(id, dados.ativo),
    );
  }
}
