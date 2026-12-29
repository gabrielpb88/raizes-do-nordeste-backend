import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { EnumPerfil } from '../../shared/domain/perfil';
import type { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { Autenticado } from '../../shared/interfaces/auth/autenticado.decorator';
import { UsuarioLogado } from '../../shared/interfaces/auth/usuario-logado.decorator';
import { RespostaErroDto } from '../../shared/interfaces/erros/resposta-erro.dto';
import { ConsultaPaginadaDto } from '../../shared/interfaces/paginacao/consulta-paginada.dto';
import { AderirFidelidadeUseCase } from '../app/aderir-fidelidade.use-case';
import { ConsultarContaFidelidadeUseCase } from '../app/consultar-conta-fidelidade.use-case';
import { ConsultarContaPorCpfUseCase } from '../app/consultar-conta-por-cpf.use-case';
import { ListarMovimentosPontosUseCase } from '../app/listar-movimentos-pontos.use-case';
import { RevogarConsentimentoFidelidadeUseCase } from '../app/revogar-consentimento-fidelidade.use-case';
import { AderirFidelidadeDto } from './aderir-fidelidade.dto';
import { ConsentimentoDto } from './consentimento.dto';
import { ConsultarContaPorCpfDto } from './consultar-conta-por-cpf.dto';
import { ContaFidelidadeDto, MovimentoPontosDto, MovimentosPontosPaginadosDto } from './conta-fidelidade.dto';

const SEM_ADESAO = {
  type: RespostaErroDto,
  description: 'Cliente sem adesão ao programa de fidelidade (CONTA_FIDELIDADE_NAO_ENCONTRADA)',
};

const DADOS_INVALIDOS = {
  type: RespostaErroDto,
  description: 'Dados da requisição inválidos (VALIDATION_ERROR)',
};

const JSON_INVALIDO = {
  type: RespostaErroDto,
  description: 'Corpo da requisição não é um JSON válido (BAD_REQUEST)',
};

@ApiTags('fidelidade')
@Controller('fidelidade')
export class FidelidadeController {
  constructor(
    private readonly aderirFidelidade: AderirFidelidadeUseCase,
    private readonly consultarConta: ConsultarContaFidelidadeUseCase,
    private readonly consultarContaPorCpf: ConsultarContaPorCpfUseCase,
    private readonly listarMovimentos: ListarMovimentosPontosUseCase,
    private readonly revogarConsentimento: RevogarConsentimentoFidelidadeUseCase,
  ) {}

  @Post('adesao')
  @Autenticado(EnumPerfil.CLIENTE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Adere ao programa de fidelidade',
    description:
      'Só o CLIENTE adere, para a própria conta. Exige o CPF e o aceite (aceiteFidelidade: true), registrado como consentimento FIDELIDADE com a data. O CPF é coletado só para a fidelidade (RF01) e volta mascarado. Depois de uma revogação, a nova adesão usa o mesmo CPF e reativa a conta com o saldo guardado.',
  })
  @ApiCreatedResponse({ type: ContaFidelidadeDto })
  @ApiBadRequestResponse(JSON_INVALIDO)
  @ApiConflictResponse({
    type: RespostaErroDto,
    description:
      'Cliente com adesão ativa (ADESAO_JA_REALIZADA), CPF ligado a outra conta (CPF_JA_CADASTRADO) ou nova adesão com CPF diferente do da conta (CPF_DIFERENTE_DA_CONTA)',
  })
  @ApiUnprocessableEntityResponse({
    type: RespostaErroDto,
    description: 'CPF inválido ou aceiteFidelidade diferente de true (VALIDATION_ERROR)',
  })
  async aderir(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Body() dados: AderirFidelidadeDto,
  ): Promise<ContaFidelidadeDto> {
    return ContaFidelidadeDto.deConta(await this.aderirFidelidade.executar(usuario, dados.cpf), true);
  }

  @Get()
  @Autenticado(EnumPerfil.CLIENTE)
  @ApiOperation({
    summary: 'Consulta o saldo de pontos do próprio cliente',
    description:
      'Cada ponto vale R$ 0,10 no resgate (RN10). Depois da revogação do consentimento, a conta aparece com ativa: false e o saldo guardado.',
  })
  @ApiOkResponse({ type: ContaFidelidadeDto })
  @ApiNotFoundResponse(SEM_ADESAO)
  async consultar(@UsuarioLogado() usuario: UsuarioAutenticado): Promise<ContaFidelidadeDto> {
    const { conta, ativa } = await this.consultarConta.executar(usuario);

    return ContaFidelidadeDto.deConta(conta, ativa);
  }

  @Get('movimentos')
  @Autenticado(EnumPerfil.CLIENTE)
  @ApiOperation({
    summary: 'Lista o histórico de pontos do próprio cliente',
    description:
      'Paginado, do mais recente para o mais antigo: CREDITO na aprovação do pagamento (RN09), RESGATE no pedido e ESTORNO no cancelamento.',
  })
  @ApiOkResponse({ type: MovimentosPontosPaginadosDto })
  @ApiNotFoundResponse(SEM_ADESAO)
  @ApiUnprocessableEntityResponse(DADOS_INVALIDOS)
  async listar(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Query() consulta: ConsultaPaginadaDto,
  ): Promise<MovimentosPontosPaginadosDto> {
    const resultado = await this.listarMovimentos.executar(usuario, consulta.paraPaginacao());

    return { ...resultado, itens: resultado.itens.map((movimento) => MovimentoPontosDto.deMovimento(movimento)) };
  }

  @Post('consulta')
  @Autenticado(EnumPerfil.ADMIN, EnumPerfil.GERENTE, EnumPerfil.ATENDENTE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Consulta o saldo de um cliente pelo CPF',
    description:
      'Para o atendimento no BALCAO: ATENDENTE, GERENTE e ADMIN informam o CPF do cliente no corpo, para que ele não apareça na URL. Cada consulta fica registrada na auditoria (CONTA_FIDELIDADE_CONSULTADA).',
  })
  @ApiOkResponse({ type: ContaFidelidadeDto })
  @ApiBadRequestResponse(JSON_INVALIDO)
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description:
      'Nenhuma conta de fidelidade com o CPF, ou conta com o consentimento revogado (CONTA_FIDELIDADE_NAO_ENCONTRADA)',
  })
  @ApiUnprocessableEntityResponse({
    type: RespostaErroDto,
    description: 'CPF inválido (VALIDATION_ERROR)',
  })
  async consultarPorCpf(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Body() dados: ConsultarContaPorCpfDto,
  ): Promise<ContaFidelidadeDto> {
    return ContaFidelidadeDto.deConta(await this.consultarContaPorCpf.executar(usuario, dados.cpf), true);
  }

  @Post('revogacao')
  @Autenticado(EnumPerfil.CLIENTE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Revoga o consentimento do programa de fidelidade',
    description:
      'Só o CLIENTE, para a própria conta (RF13). O consentimento recebe a data da revogação e não é apagado, para manter a prova. A conta fica congelada: o saldo é guardado, mas não recebe créditos, não permite resgates e não é encontrada pelo CPF no caixa. Uma nova adesão com o mesmo CPF a reativa. Registrada na auditoria (CONSENTIMENTO_REVOGADO).',
  })
  @ApiOkResponse({ type: ConsentimentoDto })
  @ApiNotFoundResponse(SEM_ADESAO)
  @ApiConflictResponse({
    type: RespostaErroDto,
    description: 'Consentimento já revogado (CONSENTIMENTO_JA_REVOGADO)',
  })
  async revogar(@UsuarioLogado() usuario: UsuarioAutenticado): Promise<ConsentimentoDto> {
    return ConsentimentoDto.deConsentimento(await this.revogarConsentimento.executar(usuario));
  }
}
