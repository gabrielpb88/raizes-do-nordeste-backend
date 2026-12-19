import {
  MovimentacaoRegistradaDto,
  MovimentacoesPaginadasDto,
} from '../src/estoque/interfaces/movimentacao-estoque.dto';
import { SaldosPaginadosDto } from '../src/estoque/interfaces/saldo-em-estoque.dto';
import { CategoriaDto } from '../src/produtos/interfaces/categoria.dto';
import { ProdutoDto } from '../src/produtos/interfaces/produto.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { UnidadeDto } from '../src/unidades/interfaces/unidade.dto';
import { Cenario, UsuarioDeTeste } from './apoio/cenario';

const ID_INEXISTENTE = 2147483647;

describe('Estoque (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let unidade: UnidadeDto;
  let outraUnidade: UnidadeDto;
  let gerente: UsuarioDeTeste;
  let atendente: UsuarioDeTeste;
  let cozinha: UsuarioDeTeste;
  let categoria: CategoriaDto;

  function movimentar(token: string, dados: Record<string, unknown>) {
    return cenario.http().post('/estoque/movimentacoes').auth(token, { type: 'bearer' }).send(dados);
  }

  async function consultarSaldo(produtoId: number): Promise<number> {
    const resposta = await cenario
      .http()
      .get(`/estoque?unidadeId=${unidade.id}&produtoId=${produtoId}`)
      .auth(gerente.token, { type: 'bearer' })
      .expect(200);

    return (resposta.body as SaldosPaginadosDto).itens[0].saldo;
  }

  async function produtoComSaldo(saldo: number): Promise<ProdutoDto> {
    const produto = await cenario.criarProduto(admin.token, categoria.id);
    await movimentar(gerente.token, {
      unidadeId: unidade.id,
      produtoId: produto.id,
      tipo: 'ENTRADA',
      quantidade: saldo,
    }).expect(201);

    return produto;
  }

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    unidade = await cenario.criarUnidade(admin.token);
    outraUnidade = await cenario.criarUnidade(admin.token);
    gerente = await cenario.criarFuncionario(admin.token, 'GERENTE', unidade.id);
    atendente = await cenario.criarFuncionario(admin.token, 'ATENDENTE', unidade.id);
    cozinha = await cenario.criarFuncionario(admin.token, 'COZINHA', unidade.id);
    categoria = await cenario.criarCategoria(admin.token);
  });

  afterAll(() => cenario.encerrar());

  describe('POST /estoque/movimentacoes', () => {
    it('ATENDENTE registra a entrada de um produto sem vínculo: o vínculo nasce inativo no cardápio', async () => {
      const produto = await cenario.criarProduto(admin.token, categoria.id);

      const resposta = await movimentar(atendente.token, {
        unidadeId: unidade.id,
        produtoId: produto.id,
        tipo: 'ENTRADA',
        quantidade: 20,
      }).expect(201);

      expect(resposta.body).toMatchObject({
        unidadeId: unidade.id,
        produtoId: produto.id,
        tipo: 'ENTRADA',
        quantidade: 20,
        usuarioId: atendente.id,
        saldo: 20,
      } satisfies Partial<MovimentacaoRegistradaDto>);

      const saldos = await cenario
        .http()
        .get(`/estoque?unidadeId=${unidade.id}&produtoId=${produto.id}`)
        .auth(cozinha.token, { type: 'bearer' })
        .expect(200);
      expect((saldos.body as SaldosPaginadosDto).itens).toEqual([
        expect.objectContaining({ saldo: 20, ativoNaUnidade: false }),
      ]);
    });

    it('GERENTE registra a saída e o saldo diminui', async () => {
      const produto = await produtoComSaldo(10);

      const resposta = await movimentar(gerente.token, {
        unidadeId: unidade.id,
        produtoId: produto.id,
        tipo: 'SAIDA',
        quantidade: 4,
      }).expect(201);

      expect((resposta.body as MovimentacaoRegistradaDto).saldo).toBe(6);
    });

    it('responde 409 ESTOQUE_INSUFICIENTE para saída maior que o saldo, sem alterar o saldo', async () => {
      const produto = await produtoComSaldo(3);

      const resposta = await movimentar(gerente.token, {
        unidadeId: unidade.id,
        produtoId: produto.id,
        tipo: 'SAIDA',
        quantidade: 4,
      }).expect(409);

      expect(resposta.body).toMatchObject({
        error: 'ESTOQUE_INSUFICIENTE',
        message: `Estoque insuficiente para o produto ${produto.id}.`,
      });
      expect(await consultarSaldo(produto.id)).toBe(3);
    });

    it('vende o último item uma única vez, mesmo com saídas simultâneas (RNF07)', async () => {
      const produto = await produtoComSaldo(1);
      const saida = {
        unidadeId: unidade.id,
        produtoId: produto.id,
        tipo: 'SAIDA',
        quantidade: 1,
      };

      const respostas = await Promise.all([movimentar(gerente.token, saida), movimentar(atendente.token, saida)]);

      expect(respostas.map((resposta) => resposta.status).sort()).toEqual([201, 409]);
      expect(await consultarSaldo(produto.id)).toBe(0);
    });

    it('responde 422 para tipo ESTORNO, que não é manual', async () => {
      const resposta = await movimentar(gerente.token, {
        unidadeId: unidade.id,
        produtoId: 1,
        tipo: 'ESTORNO',
        quantidade: 1,
      }).expect(422);

      expect((resposta.body as RespostaErroDto).details).toEqual([
        { field: 'tipo', issue: 'tipo deve ser ENTRADA ou SAIDA' },
      ]);
    });

    it('responde 404 PRODUTO_NAO_ENCONTRADO para produto inexistente', async () => {
      const resposta = await movimentar(gerente.token, {
        unidadeId: unidade.id,
        produtoId: ID_INEXISTENTE,
        tipo: 'ENTRADA',
        quantidade: 1,
      }).expect(404);

      expect((resposta.body as RespostaErroDto).error).toBe('PRODUTO_NAO_ENCONTRADO');
    });

    it('responde 403 ACESSO_NEGADO ao GERENTE em outra unidade (RN12)', async () => {
      const resposta = await movimentar(gerente.token, {
        unidadeId: outraUnidade.id,
        produtoId: 1,
        tipo: 'ENTRADA',
        quantidade: 1,
      }).expect(403);

      expect((resposta.body as RespostaErroDto).error).toBe('ACESSO_NEGADO');
    });

    it('responde 403 FORBIDDEN à COZINHA', async () => {
      const resposta = await movimentar(cozinha.token, {
        unidadeId: unidade.id,
        produtoId: 1,
        tipo: 'ENTRADA',
        quantidade: 1,
      }).expect(403);

      expect((resposta.body as RespostaErroDto).error).toBe('FORBIDDEN');
    });

    it('responde 401 sem token', async () => {
      const resposta = await cenario.http().post('/estoque/movimentacoes').send({}).expect(401);

      expect((resposta.body as RespostaErroDto).error).toBe('UNAUTHORIZED');
    });
  });

  describe('consultas', () => {
    it('GET /estoque responde 422 sem unidadeId', async () => {
      const resposta = await cenario.http().get('/estoque').auth(gerente.token, { type: 'bearer' }).expect(422);

      expect((resposta.body as RespostaErroDto).details).toEqual([
        { field: 'unidadeId', issue: 'unidadeId é obrigatório' },
      ]);
    });

    it('GET /estoque/movimentacoes lista o histórico do produto, do mais recente ao mais antigo', async () => {
      const produto = await produtoComSaldo(10);
      await movimentar(atendente.token, {
        unidadeId: unidade.id,
        produtoId: produto.id,
        tipo: 'SAIDA',
        quantidade: 2,
      }).expect(201);

      const resposta = await cenario
        .http()
        .get(`/estoque/movimentacoes?unidadeId=${unidade.id}&produtoId=${produto.id}`)
        .auth(cozinha.token, { type: 'bearer' })
        .expect(200);
      const pagina = resposta.body as MovimentacoesPaginadasDto;

      expect(pagina.total).toBe(2);
      expect(
        pagina.itens.map(({ tipo, quantidade, usuarioId }) => ({
          tipo,
          quantidade,
          usuarioId,
        })),
      ).toEqual([
        { tipo: 'SAIDA', quantidade: 2, usuarioId: atendente.id },
        { tipo: 'ENTRADA', quantidade: 10, usuarioId: gerente.id },
      ]);
    });
  });
});
