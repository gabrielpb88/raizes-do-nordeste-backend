import { PedidoDto } from '../src/pedidos/interfaces/pedido.dto';
import { ProdutoDto } from '../src/produtos/interfaces/produto.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { UnidadeDto } from '../src/unidades/interfaces/unidade.dto';
import { DadosPessoaisDto } from '../src/usuarios/interfaces/dados-pessoais.dto';
import { Cenario, UsuarioDeTeste } from './apoio/cenario';
import { gerarCpf } from './apoio/gerar-cpf';

describe('Consulta dos dados pessoais (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let atendente: UsuarioDeTeste;
  let unidade: UnidadeDto;
  let produto: ProdutoDto;

  function consultar(token?: string) {
    const requisicao = cenario.http().get('/usuarios/me/dados');

    return token ? requisicao.auth(token, { type: 'bearer' }) : requisicao;
  }

  function enviar(rota: string, dados: Record<string, unknown>, token: string) {
    return cenario.http().post(rota).auth(token, { type: 'bearer' }).send(dados);
  }

  function consultasAuditadas(usuarioId: number) {
    return cenario.prisma.client.logAuditoria.findMany({
      where: { acao: 'DADOS_PESSOAIS_CONSULTADOS', entidadeId: String(usuarioId) },
    });
  }

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    unidade = await cenario.criarUnidade(admin.token);
    await cenario.abrirUnidade(admin.token, unidade.id);
    atendente = await cenario.criarFuncionario(admin.token, 'ATENDENTE', unidade.id);
    const categoria = await cenario.criarCategoria(admin.token);
    produto = await cenario.criarProduto(admin.token, categoria.id);

    await enviar(
      '/estoque/movimentacoes',
      { unidadeId: unidade.id, produtoId: produto.id, tipo: 'ENTRADA', quantidade: 20 },
      admin.token,
    ).expect(201);
    await cenario
      .http()
      .patch(`/unidades/${unidade.id}/produtos/${produto.id}/ativo`)
      .auth(admin.token, { type: 'bearer' })
      .send({ ativo: true })
      .expect(200);
  });

  afterAll(() => cenario.encerrar());

  it('devolve o cadastro, a fidelidade com o CPF completo, os consentimentos e os resumos, e audita a consulta', async () => {
    const cliente = await cenario.criarCliente();
    const cpf = gerarCpf();
    await enviar('/fidelidade/adesao', { cpf, aceiteFidelidade: true }, cliente.token).expect(201);
    await enviar('/fidelidade/revogacao', {}, cliente.token).expect(200);
    await enviar('/fidelidade/adesao', { cpf, aceiteFidelidade: true }, cliente.token).expect(201);
    await cenario.prisma.client.contaFidelidade.update({ where: { usuarioId: cliente.id }, data: { saldoPontos: 30 } });

    const pedido = (
      await enviar(
        '/pedidos',
        {
          unidadeId: unidade.id,
          canalPedido: 'APP',
          itens: [{ produtoId: produto.id, quantidade: 2 }],
          pontosResgatados: 10,
        },
        cliente.token,
      ).expect(201)
    ).body as PedidoDto;

    const resposta = await consultar(cliente.token).expect(200);
    const dados = resposta.body as DadosPessoaisDto;

    expect(dados.usuario).toEqual({
      id: cliente.id,
      nome: cliente.nome,
      email: cliente.email,
      matricula: null,
      perfil: 'CLIENTE',
      unidadeId: null,
      ativo: true,
      criadoEm: cliente.criadoEm,
    });
    expect(JSON.stringify(dados)).not.toMatch(/senha/i);
    expect(dados.fidelidade).toEqual({
      cpf,
      saldoPontos: 20,
      saldoEmReais: 2,
      aderiuEm: expect.any(String) as string,
      ativa: true,
    });
    expect(dados.consentimentos).toHaveLength(2);
    expect(dados.consentimentos[0]).toMatchObject({
      finalidade: 'FIDELIDADE',
      revogadoEm: expect.any(String) as string,
    });
    expect(dados.consentimentos[1]).toMatchObject({ finalidade: 'FIDELIDADE', revogadoEm: null });
    expect(dados.pedidos).toEqual({ total: 1, primeiroEm: pedido.criadoEm, ultimoEm: pedido.criadoEm });
    expect(dados.movimentosPontos).toMatchObject({ total: 1 });

    expect(await consultasAuditadas(cliente.id)).toMatchObject([
      {
        usuarioId: cliente.id,
        entidade: 'usuario',
        dados: {},
        requestId: resposta.headers['x-request-id'],
      },
    ]);
  });

  it('quem não aderiu e os funcionários recebem a fidelidade nula e os resumos zerados; sem token, 401', async () => {
    const cliente = await cenario.criarCliente();
    const vazio = { total: 0, primeiroEm: null, ultimoEm: null };

    const casos: { usuario: UsuarioDeTeste; perfil: string; matricula: boolean }[] = [
      { usuario: cliente, perfil: 'CLIENTE', matricula: false },
      { usuario: atendente, perfil: 'ATENDENTE', matricula: true },
    ];

    for (const caso of casos) {
      const dados = (await consultar(caso.usuario.token).expect(200)).body as DadosPessoaisDto;

      expect(dados.usuario).toMatchObject({ id: caso.usuario.id, perfil: caso.perfil });
      expect(typeof dados.usuario.matricula === 'string').toBe(caso.matricula);
      expect(dados).toMatchObject({ fidelidade: null, consentimentos: [], pedidos: vazio, movimentosPontos: vazio });
      expect(await consultasAuditadas(caso.usuario.id)).toHaveLength(1);
    }

    const semToken = await consultar().expect(401);
    expect((semToken.body as RespostaErroDto).error).toBe('UNAUTHORIZED');
  });
});
