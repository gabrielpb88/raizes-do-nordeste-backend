import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { Publica } from '../../shared/interfaces/auth/publica.decorator';
import { RespostaErroDto } from '../../shared/interfaces/erros/resposta-erro.dto';
import { AutenticarUseCase } from '../app/autenticar.use-case';
import { LoginDto } from './login.dto';
import { TokenDto } from './token.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly autenticar: AutenticarUseCase) {}

  @Post('login')
  @Publica()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Autentica um usuário e devolve o token de acesso',
    description:
      'Clientes e ADMIN entram com email e senha; funcionários, com matricula e senha. O token vai no cabeçalho Authorization: Bearer <token>.',
  })
  @ApiOkResponse({ type: TokenDto })
  @ApiBadRequestResponse({
    type: RespostaErroDto,
    description: 'Corpo da requisição não é um JSON válido (BAD_REQUEST)',
  })
  @ApiUnauthorizedResponse({
    type: RespostaErroDto,
    description: 'Credenciais inválidas (CREDENCIAIS_INVALIDAS)',
  })
  @ApiUnprocessableEntityResponse({
    type: RespostaErroDto,
    description: 'Dados da requisição inválidos (VALIDATION_ERROR)',
  })
  async login(@Body() dados: LoginDto): Promise<TokenDto> {
    const credenciais =
      dados.matricula !== undefined
        ? { matricula: dados.matricula, senha: dados.senha }
        : { email: dados.email!, senha: dados.senha };

    return TokenDto.deToken(await this.autenticar.executar(credenciais));
  }
}
