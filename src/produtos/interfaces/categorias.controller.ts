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
import { AlterarAtivoCategoriaUseCase } from '../app/alterar-ativo-categoria.use-case';
import { BuscarCategoriaUseCase } from '../app/buscar-categoria.use-case';
import { CriarCategoriaUseCase } from '../app/criar-categoria.use-case';
import { ListarCategoriasUseCase } from '../app/listar-categorias.use-case';
import { SubstituirCategoriaUseCase } from '../app/substituir-categoria.use-case';
import { CategoriaDto, CategoriasPaginadasDto } from './categoria.dto';
import { DadosCategoriaDto } from './dados-categoria.dto';
import { ListarCategoriasDto } from './listar-categorias.dto';

const CATEGORIA_NAO_ENCONTRADA = {
  type: RespostaErroDto,
  description: 'Categoria não encontrada (CATEGORIA_NAO_ENCONTRADA)',
};

const NOME_REPETIDO = {
  type: RespostaErroDto,
  description:
    'Já existe uma categoria com esse nome (CATEGORIA_JA_CADASTRADA)',
};

const JSON_INVALIDO = {
  type: RespostaErroDto,
  description: 'Corpo da requisição não é um JSON válido (BAD_REQUEST)',
};

@ApiTags('categorias')
@ApiUnprocessableEntityResponse({
  type: RespostaErroDto,
  description: 'Dados da requisição inválidos (VALIDATION_ERROR)',
})
@Controller('categorias')
export class CategoriasController {
  constructor(
    private readonly listarCategorias: ListarCategoriasUseCase,
    private readonly buscarCategoria: BuscarCategoriaUseCase,
    private readonly criarCategoria: CriarCategoriaUseCase,
    private readonly substituirCategoria: SubstituirCategoriaUseCase,
    private readonly alterarAtivoCategoria: AlterarAtivoCategoriaUseCase,
  ) {}

  @Get()
  @Publica()
  @ApiOperation({
    summary: 'Lista as categorias de produtos',
    description: 'Rota pública, paginada e com filtro opcional por ativo.',
  })
  @ApiOkResponse({ type: CategoriasPaginadasDto })
  async listar(
    @Query() consulta: ListarCategoriasDto,
  ): Promise<CategoriasPaginadasDto> {
    const resultado = await this.listarCategorias.executar(
      { ativo: consulta.ativo },
      consulta.paraPaginacao(),
    );

    return {
      ...resultado,
      itens: resultado.itens.map((categoria) =>
        CategoriaDto.deCategoria(categoria),
      ),
    };
  }

  @Get(':id')
  @Publica()
  @ApiOperation({
    summary: 'Consulta uma categoria',
    description: 'Rota pública.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ type: CategoriaDto })
  @ApiNotFoundResponse(CATEGORIA_NAO_ENCONTRADA)
  async buscar(@Param('id', ParseIdPipe) id: number): Promise<CategoriaDto> {
    return CategoriaDto.deCategoria(await this.buscarCategoria.executar(id));
  }

  @Post()
  @Autenticado('ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Cadastra uma categoria',
    description: 'Somente ADMIN. A categoria é criada ativa.',
  })
  @ApiCreatedResponse({ type: CategoriaDto })
  @ApiBadRequestResponse(JSON_INVALIDO)
  @ApiConflictResponse(NOME_REPETIDO)
  async criar(@Body() dados: DadosCategoriaDto): Promise<CategoriaDto> {
    return CategoriaDto.deCategoria(
      await this.criarCategoria.executar(dados.nome),
    );
  }

  @Put(':id')
  @Autenticado('ADMIN')
  @ApiOperation({
    summary: 'Substitui o nome de uma categoria',
    description:
      'Somente ADMIN. A situação ativa não é alterada por esta rota.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ type: CategoriaDto })
  @ApiBadRequestResponse(JSON_INVALIDO)
  @ApiNotFoundResponse(CATEGORIA_NAO_ENCONTRADA)
  @ApiConflictResponse(NOME_REPETIDO)
  async substituir(
    @Param('id', ParseIdPipe) id: number,
    @Body() dados: DadosCategoriaDto,
  ): Promise<CategoriaDto> {
    return CategoriaDto.deCategoria(
      await this.substituirCategoria.executar(id, dados.nome),
    );
  }

  @Patch(':id/ativo')
  @Autenticado('ADMIN')
  @ApiOperation({
    summary: 'Ativa ou inativa uma categoria',
    description:
      'Somente ADMIN. Categoria inativa não recebe produtos, e os produtos dela saem do cardápio de todas as unidades, sem serem excluídos.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ type: CategoriaDto })
  @ApiBadRequestResponse(JSON_INVALIDO)
  @ApiNotFoundResponse(CATEGORIA_NAO_ENCONTRADA)
  async alterarAtivo(
    @Param('id', ParseIdPipe) id: number,
    @Body() dados: AlterarAtivoDto,
  ): Promise<CategoriaDto> {
    return CategoriaDto.deCategoria(
      await this.alterarAtivoCategoria.executar(id, dados.ativo),
    );
  }
}
