import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../../src/app.module';
import { TokenDto } from '../../src/auth/interfaces/token.dto';
import { CategoriaDto } from '../../src/produtos/interfaces/categoria.dto';
import { ProdutoDto } from '../../src/produtos/interfaces/produto.dto';
import { PerfilFuncionario } from '../../src/shared/domain/perfil';
import { PrismaService } from '../../src/shared/infra/prisma/prisma.service';
import { configurarSwagger } from '../../src/shared/interfaces/swagger';
import { UnidadeDto } from '../../src/unidades/interfaces/unidade.dto';
import { UsuarioDto } from '../../src/usuarios/interfaces/usuario.dto';

export const SENHA_TESTE = 'Teste@2026';

export interface UsuarioDeTeste extends UsuarioDto {
  token: string;
}

export class Cenario {
  private readonly usuariosCriados: number[] = [];
  private readonly unidadesCriadas: number[] = [];
  private readonly categoriasCriadas: number[] = [];
  private readonly produtosCriados: number[] = [];

  private constructor(
    readonly app: INestApplication<App>,
    readonly prisma: PrismaService,
  ) {}

  static async iniciar(): Promise<Cenario> {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    const app = moduleRef.createNestApplication<INestApplication<App>>({
      logger: false,
    });
    configurarSwagger(app);
    await app.init();

    return new Cenario(app, app.get(PrismaService));
  }

  http() {
    return request(this.app.getHttpServer());
  }

  registrarUsuario(id: number): void {
    this.usuariosCriados.push(id);
  }

  registrarUnidade(id: number): void {
    this.unidadesCriadas.push(id);
  }

  registrarCategoria(id: number): void {
    this.categoriasCriadas.push(id);
  }

  registrarProduto(id: number): void {
    this.produtosCriados.push(id);
  }

  async entrar(credenciais: Record<string, string>): Promise<string> {
    const resposta = await this.http().post('/auth/login').send(credenciais).expect(200);

    return (resposta.body as TokenDto).token;
  }

  async criarAdmin(): Promise<UsuarioDeTeste> {
    const email = `admin-${randomUUID()}@raizes.com.br`;
    const registro = await this.prisma.client.usuario.create({
      data: {
        nome: 'Admin de Teste',
        email,
        perfil: 'ADMIN',
        senhaHash: await argon2.hash(SENHA_TESTE),
      },
    });
    this.registrarUsuario(registro.id);

    return {
      id: registro.id,
      nome: registro.nome,
      email,
      matricula: null,
      perfil: 'ADMIN',
      unidadeId: null,
      ativo: true,
      criadoEm: registro.criadoEm.toISOString(),
      token: await this.entrar({ email, senha: SENHA_TESTE }),
    };
  }

  async criarUnidade(tokenAdmin: string, dados: Partial<Record<string, string>> = {}): Promise<UnidadeDto> {
    const resposta = await this.http()
      .post('/unidades')
      .auth(tokenAdmin, { type: 'bearer' })
      .send({
        nome: 'Raízes do Nordeste - Teste',
        endereco: 'Rua de Teste, 10',
        cidade: 'Cidade de Teste',
        uf: 'PE',
        horarioFuncionamento: 'Seg a Sex 8h-18h',
        ...dados,
      })
      .expect(201);
    const unidade = resposta.body as UnidadeDto;
    this.registrarUnidade(unidade.id);

    return unidade;
  }

  async abrirUnidade(tokenAdmin: string, unidadeId: number): Promise<void> {
    await this.http()
      .patch(`/unidades/${unidadeId}/situacao`)
      .auth(tokenAdmin, { type: 'bearer' })
      .send({ situacao: 'ABERTA' })
      .expect(200);
  }

  async criarFuncionario(token: string, perfil: PerfilFuncionario, unidadeId: number): Promise<UsuarioDeTeste> {
    const resposta = await this.http()
      .post('/usuarios/funcionarios')
      .auth(token, { type: 'bearer' })
      .send({
        nome: `${perfil} de Teste`,
        perfil,
        unidadeId,
        senha: SENHA_TESTE,
      })
      .expect(201);
    const funcionario = resposta.body as UsuarioDto;
    this.registrarUsuario(funcionario.id);

    return {
      ...funcionario,
      token: await this.entrar({
        matricula: funcionario.matricula!,
        senha: SENHA_TESTE,
      }),
    };
  }

  async criarCliente(): Promise<UsuarioDeTeste> {
    const resposta = await this.http()
      .post('/usuarios')
      .send({
        nome: 'Cliente de Teste',
        email: `cliente-${randomUUID()}@email.com.br`,
        senha: SENHA_TESTE,
      })
      .expect(201);
    const cliente = resposta.body as UsuarioDto;
    this.registrarUsuario(cliente.id);

    return {
      ...cliente,
      token: await this.entrar({ email: cliente.email!, senha: SENHA_TESTE }),
    };
  }

  async criarCategoria(tokenAdmin: string, nome = `Categoria ${randomUUID()}`): Promise<CategoriaDto> {
    const resposta = await this.http()
      .post('/categorias')
      .auth(tokenAdmin, { type: 'bearer' })
      .send({ nome })
      .expect(201);
    const categoria = resposta.body as CategoriaDto;
    this.registrarCategoria(categoria.id);

    return categoria;
  }

  async criarProduto(
    tokenAdmin: string,
    categoriaId: number,
    dados: Record<string, unknown> = {},
  ): Promise<ProdutoDto> {
    const resposta = await this.http()
      .post('/produtos')
      .auth(tokenAdmin, { type: 'bearer' })
      .send({
        categoriaId,
        nome: 'Produto de Teste',
        descricao: 'Produto criado pelos testes.',
        preco: 10,
        ...dados,
      })
      .expect(201);
    const produto = resposta.body as ProdutoDto;
    this.registrarProduto(produto.id);

    return produto;
  }

  async encerrar(): Promise<void> {
    const movimentacoesCriadas = {
      OR: [
        { produtoId: { in: this.produtosCriados } },
        { unidadeId: { in: this.unidadesCriadas } },
        { usuarioId: { in: this.usuariosCriados } },
      ],
    };
    const pedidosCriados = {
      OR: [
        { unidadeId: { in: this.unidadesCriadas } },
        { clienteId: { in: this.usuariosCriados } },
        { registradoPorId: { in: this.usuariosCriados } },
      ],
    };
    await this.apagarAuditoria(
      await this.prisma.client.pedido.findMany({ where: pedidosCriados, select: { id: true } }),
      await this.prisma.client.movimentacaoEstoque.findMany({ where: movimentacoesCriadas, select: { id: true } }),
    );
    await this.prisma.client.movimentacaoEstoque.deleteMany({ where: movimentacoesCriadas });
    await this.prisma.client.pagamento.deleteMany({ where: { pedido: pedidosCriados } });
    await this.prisma.client.movimentoPontos.deleteMany({
      where: { OR: [{ usuarioId: { in: this.usuariosCriados } }, { pedido: pedidosCriados }] },
    });
    await this.prisma.client.pedido.deleteMany({ where: pedidosCriados });
    await this.prisma.client.produtoUnidade.deleteMany({
      where: {
        OR: [{ produtoId: { in: this.produtosCriados } }, { unidadeId: { in: this.unidadesCriadas } }],
      },
    });
    await this.prisma.client.produto.deleteMany({
      where: { id: { in: this.produtosCriados } },
    });
    await this.prisma.client.categoria.deleteMany({
      where: { id: { in: this.categoriasCriadas } },
    });
    await this.prisma.client.contaFidelidade.deleteMany({ where: { usuarioId: { in: this.usuariosCriados } } });
    await this.prisma.client.consentimento.deleteMany({ where: { usuarioId: { in: this.usuariosCriados } } });
    await this.prisma.client.usuario.deleteMany({
      where: { id: { in: this.usuariosCriados } },
    });
    await this.prisma.client.unidade.deleteMany({
      where: { id: { in: this.unidadesCriadas } },
    });
    await this.app.close();
  }

  private async apagarAuditoria(pedidos: { id: number }[], movimentacoes: { id: number }[]): Promise<void> {
    const ids = (registros: { id: number }[]) => registros.map((registro) => String(registro.id));

    await this.prisma.client.$transaction(async (transacao) => {
      await transacao.$executeRaw`ALTER TABLE log_auditoria DISABLE TRIGGER log_auditoria_somente_inclusao`;
      await transacao.logAuditoria.deleteMany({
        where: {
          OR: [
            { usuarioId: { in: this.usuariosCriados } },
            { entidade: 'pedido', entidadeId: { in: ids(pedidos) } },
            { entidade: 'movimentacao_estoque', entidadeId: { in: ids(movimentacoes) } },
          ],
        },
      });
      await transacao.$executeRaw`ALTER TABLE log_auditoria ENABLE TRIGGER log_auditoria_somente_inclusao`;
    });
  }
}
