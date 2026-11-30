// Testes do contrato PharmaChain (seção 9 da especificação + regras de medicamentos controlados).
// Rodar na raiz do repositório: npm run test:pharmachain
const path = require('node:path');
const { expect } = require('chai');
const { ethers } = require('hardhat');
const { loadFixture, time } = require('@nomicfoundation/hardhat-network-helpers');

const DIA = 24 * 60 * 60;

// Espelham os enums do contrato.
const Tipo = {
  Simples: 0,
  Antimicrobiano: 1,
  ControleEspecial: 2,
  NotificacaoA: 3,
  NotificacaoB: 4,
  NotificacaoB2: 5,
  Retinoide: 6,
  Talidomida: 7,
};
const Status = { Inexistente: 0n, Ativa: 1n, Esgotada: 2n, Revogada: 3n, Expirada: 4n, MedicoInativo: 5n };
const Papel = { Nenhum: 0n, Admin: 1n, Medico: 2n, Farmacia: 3n };
const Motivo = { ErroDePrescricao: 0, TrocaDeMedicamento: 1, SolicitacaoDoPaciente: 2, Outro: 3 };

const bit = (tipo) => 1n << BigInt(tipo);
const idAleatorio = () => ethers.hexlify(ethers.randomBytes(32));
const numeracao = (texto) => ethers.keccak256(ethers.toUtf8Bytes(texto));

// Mesma codificação usada pelo frontend em frontend/src/lib/hash.ts.
const TIPOS_HASH = [
  'bytes32',
  'string',
  'string',
  'string',
  'string',
  'string',
  'uint64',
  'uint8',
  'uint8',
  'string',
  'bytes32',
];
const ASSINATURA_HASH =
  'bytes32 id, string paciente, string cpf, string medicamento, string dosagem, string posologia, ' +
  'uint64 validade, uint8 maxDispensacoes, uint8 tipo, string numeracao, bytes32 salt';

function dadosReceita(extra = {}) {
  return {
    id: idAleatorio(),
    paciente: 'Fulano de Tal',
    cpf: '000.000.000-00',
    medicamento: 'Amoxicilina',
    dosagem: '500 mg',
    posologia: '1 cápsula de 8/8h por 7 dias',
    validade: 0,
    maxDispensacoes: 1,
    tipo: Tipo.Simples,
    numeracao: '',
    salt: idAleatorio(),
    ...extra,
  };
}

function hashEthers(d) {
  return ethers.keccak256(
    ethers.AbiCoder.defaultAbiCoder().encode(TIPOS_HASH, [
      d.id,
      d.paciente,
      d.cpf,
      d.medicamento,
      d.dosagem,
      d.posologia,
      d.validade,
      d.maxDispensacoes,
      d.tipo,
      d.numeracao,
      d.salt,
    ]),
  );
}

async function implantar() {
  const [admin, medico, outroMedico, farmacia, paciente] = await ethers.getSigners();
  const contrato = await ethers.deployContract('PharmaChain');
  await contrato.cadastrarMedico(medico.address);
  await contrato.cadastrarMedico(outroMedico.address);
  await contrato.cadastrarFarmacia(farmacia.address);
  return { contrato, admin, medico, outroMedico, farmacia, paciente };
}

/** Emite uma receita e devolve id, hash e validade. */
async function emitir(contrato, medico, opcoes = {}) {
  const agora = await time.latest();
  const {
    tipo = Tipo.Simples,
    maxDispensacoes = 1,
    validade = agora + 10 * DIA,
    numero = '',
  } = opcoes;
  const d = dadosReceita({ tipo, maxDispensacoes, validade, numeracao: numero });
  const hash = hashEthers(d);
  const hashNum = numero ? numeracao(numero) : ethers.ZeroHash;
  await contrato.connect(medico).emitirReceita(d.id, hash, validade, maxDispensacoes, tipo, hashNum);
  return { id: d.id, hash, validade, dados: d };
}

describe('PharmaChain', function () {
  describe('Administração', function () {
    it('admin cadastra e remove médico e farmácia, com eventos', async function () {
      const { contrato, paciente } = await loadFixture(implantar);

      await expect(contrato.cadastrarMedico(paciente.address))
        .to.emit(contrato, 'MedicoAtualizado')
        .withArgs(paciente.address, true);
      expect(await contrato.medicos(paciente.address)).to.equal(true);

      await expect(contrato.removerMedico(paciente.address))
        .to.emit(contrato, 'MedicoAtualizado')
        .withArgs(paciente.address, false);
      expect(await contrato.medicos(paciente.address)).to.equal(false);

      await expect(contrato.cadastrarFarmacia(paciente.address))
        .to.emit(contrato, 'FarmaciaAtualizada')
        .withArgs(paciente.address, true);
      await expect(contrato.removerFarmacia(paciente.address))
        .to.emit(contrato, 'FarmaciaAtualizada')
        .withArgs(paciente.address, false);
      expect(await contrato.farmacias(paciente.address)).to.equal(false);
    });

    it('outro endereço recebe NaoAutorizado em todas as funções de admin', async function () {
      const { contrato, medico, paciente } = await loadFixture(implantar);
      const c = contrato.connect(paciente);
      await expect(c.cadastrarMedico(paciente.address)).to.be.revertedWithCustomError(contrato, 'NaoAutorizado');
      await expect(c.removerMedico(medico.address)).to.be.revertedWithCustomError(contrato, 'NaoAutorizado');
      await expect(c.cadastrarFarmacia(paciente.address)).to.be.revertedWithCustomError(contrato, 'NaoAutorizado');
      await expect(c.removerFarmacia(paciente.address)).to.be.revertedWithCustomError(contrato, 'NaoAutorizado');
      await expect(c.definirTiposMedico(medico.address, 0)).to.be.revertedWithCustomError(contrato, 'NaoAutorizado');
      await expect(c.definirRegra(Tipo.Simples, DIA, 1, false)).to.be.revertedWithCustomError(
        contrato,
        'NaoAutorizado',
      );
    });

    it('recusa endereço zero e papéis conflitantes', async function () {
      const { contrato, admin, medico, farmacia } = await loadFixture(implantar);
      await expect(contrato.cadastrarMedico(ethers.ZeroAddress)).to.be.revertedWithCustomError(
        contrato,
        'EnderecoInvalido',
      );
      await expect(contrato.cadastrarFarmacia(ethers.ZeroAddress)).to.be.revertedWithCustomError(
        contrato,
        'EnderecoInvalido',
      );
      await expect(contrato.cadastrarMedico(admin.address)).to.be.revertedWithCustomError(contrato, 'PapelConflitante');
      await expect(contrato.cadastrarFarmacia(medico.address)).to.be.revertedWithCustomError(
        contrato,
        'PapelConflitante',
      );
      await expect(contrato.cadastrarMedico(farmacia.address)).to.be.revertedWithCustomError(
        contrato,
        'PapelConflitante',
      );
    });

    it('papelDe identifica admin, médico, farmácia e nenhum', async function () {
      const { contrato, admin, medico, farmacia, paciente } = await loadFixture(implantar);
      expect(await contrato.papelDe(admin.address)).to.equal(Papel.Admin);
      expect(await contrato.papelDe(medico.address)).to.equal(Papel.Medico);
      expect(await contrato.papelDe(farmacia.address)).to.equal(Papel.Farmacia);
      expect(await contrato.papelDe(paciente.address)).to.equal(Papel.Nenhum);
    });

    it('cadastro libera os tipos padrão; notificação A, retinoide e talidomida ficam de fora', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      const padrao = await contrato.TIPOS_PADRAO();
      expect(await contrato.tiposPermitidos(medico.address)).to.equal(padrao);
      expect(await contrato.podeEmitir(medico.address, Tipo.NotificacaoB)).to.equal(true);
      expect(await contrato.podeEmitir(medico.address, Tipo.NotificacaoA)).to.equal(false);
      expect(await contrato.podeEmitir(medico.address, Tipo.Retinoide)).to.equal(false);
      expect(await contrato.podeEmitir(medico.address, Tipo.Talidomida)).to.equal(false);
    });

    it('definirTiposMedico atualiza a máscara e exige que o endereço seja médico', async function () {
      const { contrato, medico, farmacia } = await loadFixture(implantar);
      const mascara = bit(Tipo.Simples) | bit(Tipo.NotificacaoA);
      await expect(contrato.definirTiposMedico(medico.address, mascara))
        .to.emit(contrato, 'TiposMedicoAtualizados')
        .withArgs(medico.address, mascara);
      expect(await contrato.podeEmitir(medico.address, Tipo.NotificacaoA)).to.equal(true);
      expect(await contrato.podeEmitir(medico.address, Tipo.Antimicrobiano)).to.equal(false);

      await expect(contrato.definirTiposMedico(farmacia.address, mascara)).to.be.revertedWithCustomError(
        contrato,
        'NaoAutorizado',
      );
    });

    it('podeEmitir é falso para médico desativado', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      await contrato.removerMedico(medico.address);
      expect(await contrato.podeEmitir(medico.address, Tipo.Simples)).to.equal(false);
    });

    it('regras iniciais seguem a Portaria 344/98 e a RDC 471/2021', async function () {
      const { contrato } = await loadFixture(implantar);
      const esperado = {
        [Tipo.Simples]: [365, 255, false],
        [Tipo.Antimicrobiano]: [90, 3, false],
        [Tipo.ControleEspecial]: [30, 1, false],
        [Tipo.NotificacaoA]: [30, 1, true],
        [Tipo.NotificacaoB]: [30, 1, true],
        [Tipo.NotificacaoB2]: [30, 1, true],
        [Tipo.Retinoide]: [30, 1, true],
        [Tipo.Talidomida]: [20, 1, true],
      };
      for (const [tipo, [dias, max, exige]] of Object.entries(esperado)) {
        const r = await contrato.regras(tipo);
        expect(r.validadeMaxima).to.equal(BigInt(dias * DIA));
        expect(r.maxDispensacoes).to.equal(BigInt(max));
        expect(r.exigeNumeracao).to.equal(exige);
      }
    });

    it('definirRegra atualiza a regra, emite evento e recusa valores zerados', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      await expect(contrato.definirRegra(Tipo.Simples, 5 * DIA, 2, true))
        .to.emit(contrato, 'RegraAtualizada')
        .withArgs(Tipo.Simples, 5 * DIA, 2, true);

      // A nova regra vale para as próximas emissões.
      const agora = await time.latest();
      const d = dadosReceita();
      await expect(
        contrato.connect(medico).emitirReceita(d.id, hashEthers(d), agora + 6 * DIA, 1, Tipo.Simples, ethers.ZeroHash),
      ).to.be.revertedWithCustomError(contrato, 'ValidadeAcimaDoPermitido');

      await expect(contrato.definirRegra(Tipo.Simples, 0, 1, false)).to.be.revertedWithCustomError(
        contrato,
        'RegraInvalida',
      );
      await expect(contrato.definirRegra(Tipo.Simples, DIA, 0, false)).to.be.revertedWithCustomError(
        contrato,
        'RegraInvalida',
      );
    });
  });

  describe('Emissão', function () {
    it('médico emite e o evento ReceitaEmitida sai com os campos certos', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      const agora = await time.latest();
      const d = dadosReceita({ validade: agora + 7 * DIA, maxDispensacoes: 2 });
      const hash = hashEthers(d);

      await expect(
        contrato.connect(medico).emitirReceita(d.id, hash, d.validade, 2, Tipo.Simples, ethers.ZeroHash),
      )
        .to.emit(contrato, 'ReceitaEmitida')
        .withArgs(d.id, medico.address, Tipo.Simples, d.validade, 2);

      const dados = await contrato.dadosReceita(d.id);
      expect(dados.medico).to.equal(medico.address);
      expect(dados.tipo).to.equal(BigInt(Tipo.Simples));
      expect(dados.validade).to.equal(BigInt(d.validade));
      expect(dados.maxDispensacoes).to.equal(2n);
      expect(dados.dispensacoes).to.equal(0n);
      expect(dados.revogada).to.equal(false);
      expect(dados.numeracao).to.equal(ethers.ZeroHash);
      expect(dados.emitidaEm).to.be.greaterThan(0n);
    });

    it('recusa ID repetido, validade no passado e máximo igual a 0', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      const { id, hash } = await emitir(contrato, medico);
      const agora = await time.latest();
      const m = contrato.connect(medico);

      await expect(m.emitirReceita(id, hash, agora + DIA, 1, Tipo.Simples, ethers.ZeroHash)).to.be.revertedWithCustomError(
        contrato,
        'ReceitaJaExiste',
      );
      await expect(
        m.emitirReceita(idAleatorio(), hash, agora - 1, 1, Tipo.Simples, ethers.ZeroHash),
      ).to.be.revertedWithCustomError(contrato, 'ValidadeInvalida');
      await expect(
        m.emitirReceita(idAleatorio(), hash, agora + DIA, 0, Tipo.Simples, ethers.ZeroHash),
      ).to.be.revertedWithCustomError(contrato, 'MaxDispensacoesInvalido');
    });

    it('recusa ID e hash zerados', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      const agora = await time.latest();
      const m = contrato.connect(medico);
      await expect(
        m.emitirReceita(ethers.ZeroHash, idAleatorio(), agora + DIA, 1, Tipo.Simples, ethers.ZeroHash),
      ).to.be.revertedWithCustomError(contrato, 'IdInvalido');
      await expect(
        m.emitirReceita(idAleatorio(), ethers.ZeroHash, agora + DIA, 1, Tipo.Simples, ethers.ZeroHash),
      ).to.be.revertedWithCustomError(contrato, 'HashInvalido');
    });

    it('farmácia ou paciente tentando emitir recebe NaoAutorizado', async function () {
      const { contrato, farmacia, paciente } = await loadFixture(implantar);
      const agora = await time.latest();
      for (const conta of [farmacia, paciente]) {
        await expect(
          contrato.connect(conta).emitirReceita(idAleatorio(), idAleatorio(), agora + DIA, 1, Tipo.Simples, ethers.ZeroHash),
        ).to.be.revertedWithCustomError(contrato, 'NaoAutorizado');
      }
    });
  });

  describe('Medicamentos controlados', function () {
    it('recusa validade acima do máximo do tipo', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      const agora = await time.latest();
      await expect(
        contrato
          .connect(medico)
          .emitirReceita(idAleatorio(), idAleatorio(), agora + 31 * DIA, 1, Tipo.NotificacaoB, numeracao('B-1')),
      ).to.be.revertedWithCustomError(contrato, 'ValidadeAcimaDoPermitido');
    });

    it('notificação aceita só uma dispensação', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      const agora = await time.latest();
      await expect(
        contrato
          .connect(medico)
          .emitirReceita(idAleatorio(), idAleatorio(), agora + 10 * DIA, 2, Tipo.NotificacaoB, numeracao('B-1')),
      ).to.be.revertedWithCustomError(contrato, 'MaxDispensacoesInvalido');
    });

    it('notificação sem numeração reverte com NumeracaoObrigatoria', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      const agora = await time.latest();
      await expect(
        contrato
          .connect(medico)
          .emitirReceita(idAleatorio(), idAleatorio(), agora + 10 * DIA, 1, Tipo.NotificacaoB, ethers.ZeroHash),
      ).to.be.revertedWithCustomError(contrato, 'NumeracaoObrigatoria');
    });

    it('a mesma numeração não pode ser usada em duas receitas, nem depois de revogada', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      const { id } = await emitir(contrato, medico, { tipo: Tipo.NotificacaoB, numero: 'AL-B-0001' });
      expect(await contrato.numeracaoUsada(numeracao('AL-B-0001'))).to.equal(true);
      expect((await contrato.dadosReceita(id)).numeracao).to.equal(numeracao('AL-B-0001'));

      await contrato.connect(medico).revogarReceita(id, Motivo.ErroDePrescricao);
      await expect(emitir(contrato, medico, { tipo: Tipo.NotificacaoB, numero: 'AL-B-0001' })).to.be.revertedWithCustomError(
        contrato,
        'NumeracaoJaUtilizada',
      );
    });

    it('numeração informada num tipo que não exige também fica marcada como usada', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      await emitir(contrato, medico, { tipo: Tipo.ControleEspecial, numero: 'C1-77' });
      expect(await contrato.numeracaoUsada(numeracao('C1-77'))).to.equal(true);
    });

    it('médico sem habilitação para Notificação A recebe TipoNaoPermitido; habilitado, emite', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      await expect(emitir(contrato, medico, { tipo: Tipo.NotificacaoA, numero: 'A-1' })).to.be.revertedWithCustomError(
        contrato,
        'TipoNaoPermitido',
      );

      await contrato.definirTiposMedico(medico.address, (await contrato.TIPOS_PADRAO()) | bit(Tipo.NotificacaoA));
      const { id } = await emitir(contrato, medico, { tipo: Tipo.NotificacaoA, numero: 'A-1' });
      expect(await contrato.statusReceita(id)).to.equal(Status.Ativa);
    });

    it('talidomida tem validade máxima de 20 dias', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      await contrato.definirTiposMedico(medico.address, bit(Tipo.Talidomida));
      const agora = await time.latest();
      await expect(
        emitir(contrato, medico, { tipo: Tipo.Talidomida, numero: 'C3-1', validade: agora + 21 * DIA }),
      ).to.be.revertedWithCustomError(contrato, 'ValidadeAcimaDoPermitido');
      await emitir(contrato, medico, { tipo: Tipo.Talidomida, numero: 'C3-2', validade: agora + 19 * DIA });
    });

    it('antimicrobiano de uso contínuo aceita até 3 dispensações em 90 dias', async function () {
      const { contrato, medico, farmacia } = await loadFixture(implantar);
      const agora = await time.latest();
      const { id, hash } = await emitir(contrato, medico, {
        tipo: Tipo.Antimicrobiano,
        maxDispensacoes: 3,
        validade: agora + 89 * DIA,
      });
      for (let i = 0; i < 3; i++) await contrato.connect(farmacia).dispensar(id, hash);
      await expect(contrato.connect(farmacia).dispensar(id, hash)).to.be.revertedWithCustomError(
        contrato,
        'ReceitaEsgotada',
      );
      await expect(emitir(contrato, medico, { tipo: Tipo.Antimicrobiano, maxDispensacoes: 4 })).to.be.revertedWithCustomError(
        contrato,
        'MaxDispensacoesInvalido',
      );
    });
  });

  describe('Verificação', function () {
    it('verificarReceita retorna Ativa com hash certo e indica hash errado', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      const { id, hash } = await emitir(contrato, medico, { maxDispensacoes: 2 });

      const certo = await contrato.verificarReceita(id, hash);
      expect(certo.status).to.equal(Status.Ativa);
      expect(certo.hashConfere).to.equal(true);
      expect(certo.medico).to.equal(medico.address);
      expect(certo.restantes).to.equal(2n);

      const errado = await contrato.verificarReceita(id, idAleatorio());
      expect(errado.status).to.equal(Status.Ativa);
      expect(errado.hashConfere).to.equal(false);
    });

    it('receita inexistente retorna Inexistente sem reverter', async function () {
      const { contrato } = await loadFixture(implantar);
      const id = idAleatorio();
      const r = await contrato.verificarReceita(id, idAleatorio());
      expect(r.status).to.equal(Status.Inexistente);
      expect(r.hashConfere).to.equal(false);
      expect(r.medico).to.equal(ethers.ZeroAddress);
      expect(await contrato.statusReceita(id)).to.equal(Status.Inexistente);
      await expect(contrato.dadosReceita(id)).to.be.revertedWithCustomError(contrato, 'ReceitaInexistente');
    });

    it('restantes é 0 quando a receita não está Ativa', async function () {
      const { contrato, medico, farmacia } = await loadFixture(implantar);
      const { id, hash } = await emitir(contrato, medico);
      await contrato.connect(farmacia).dispensar(id, hash);
      const r = await contrato.verificarReceita(id, hash);
      expect(r.status).to.equal(Status.Esgotada);
      expect(r.restantes).to.equal(0n);
    });
  });

  describe('Dispensação', function () {
    it('dispensação com hash errado reverte com HashNaoConfere', async function () {
      const { contrato, medico, farmacia } = await loadFixture(implantar);
      const { id } = await emitir(contrato, medico);
      await expect(contrato.connect(farmacia).dispensar(id, idAleatorio())).to.be.revertedWithCustomError(
        contrato,
        'HashNaoConfere',
      );
    });

    it('receita de uso único: segunda dispensação reverte com ReceitaEsgotada', async function () {
      const { contrato, medico, farmacia } = await loadFixture(implantar);
      const { id, hash } = await emitir(contrato, medico, { tipo: Tipo.NotificacaoB, numero: 'B-9' });
      await expect(contrato.connect(farmacia).dispensar(id, hash))
        .to.emit(contrato, 'ReceitaDispensada')
        .withArgs(id, farmacia.address, Tipo.NotificacaoB, 1);
      expect(await contrato.statusReceita(id)).to.equal(Status.Esgotada);
      await expect(contrato.connect(farmacia).dispensar(id, hash)).to.be.revertedWithCustomError(
        contrato,
        'ReceitaEsgotada',
      );
    });

    it('receita de uso contínuo (máximo 3): três dispensações passam, a quarta reverte', async function () {
      const { contrato, medico, farmacia } = await loadFixture(implantar);
      const { id, hash } = await emitir(contrato, medico, { maxDispensacoes: 3 });
      for (let n = 1; n <= 3; n++) {
        await expect(contrato.connect(farmacia).dispensar(id, hash))
          .to.emit(contrato, 'ReceitaDispensada')
          .withArgs(id, farmacia.address, Tipo.Simples, n);
      }
      await expect(contrato.connect(farmacia).dispensar(id, hash)).to.be.revertedWithCustomError(
        contrato,
        'ReceitaEsgotada',
      );
    });

    it('só farmácia dispensa, e só receita existente', async function () {
      const { contrato, medico, farmacia, paciente } = await loadFixture(implantar);
      const { id, hash } = await emitir(contrato, medico);
      for (const conta of [medico, paciente]) {
        await expect(contrato.connect(conta).dispensar(id, hash)).to.be.revertedWithCustomError(
          contrato,
          'NaoAutorizado',
        );
      }
      await expect(contrato.connect(farmacia).dispensar(idAleatorio(), hash)).to.be.revertedWithCustomError(
        contrato,
        'ReceitaInexistente',
      );
    });

    it('farmácia removida não dispensa mais', async function () {
      const { contrato, medico, farmacia } = await loadFixture(implantar);
      const { id, hash } = await emitir(contrato, medico);
      await contrato.removerFarmacia(farmacia.address);
      await expect(contrato.connect(farmacia).dispensar(id, hash)).to.be.revertedWithCustomError(
        contrato,
        'NaoAutorizado',
      );
    });
  });

  describe('Validade', function () {
    it('após avançar o tempo além da validade: status Expirada e dispensação reverte', async function () {
      const { contrato, medico, farmacia } = await loadFixture(implantar);
      const { id, hash, validade } = await emitir(contrato, medico);

      await time.increaseTo(validade + 1);
      expect(await contrato.statusReceita(id)).to.equal(Status.Expirada);
      await expect(contrato.connect(farmacia).dispensar(id, hash)).to.be.revertedWithCustomError(
        contrato,
        'ReceitaExpirada',
      );
    });

    it('no segundo exato da validade a receita ainda vale', async function () {
      const { contrato, medico, farmacia } = await loadFixture(implantar);
      const { id, hash, validade } = await emitir(contrato, medico);
      await time.setNextBlockTimestamp(validade);
      await expect(contrato.connect(farmacia).dispensar(id, hash)).to.emit(contrato, 'ReceitaDispensada');
    });
  });

  describe('Revogação', function () {
    it('revogação pelo emissor funciona; por outro médico reverte com NaoEhEmissor', async function () {
      const { contrato, medico, outroMedico } = await loadFixture(implantar);
      const { id } = await emitir(contrato, medico);

      await expect(contrato.connect(outroMedico).revogarReceita(id, Motivo.Outro)).to.be.revertedWithCustomError(
        contrato,
        'NaoEhEmissor',
      );
      await expect(contrato.connect(medico).revogarReceita(id, Motivo.TrocaDeMedicamento))
        .to.emit(contrato, 'ReceitaRevogada')
        .withArgs(id, medico.address, Motivo.TrocaDeMedicamento);
      expect(await contrato.statusReceita(id)).to.equal(Status.Revogada);
      expect((await contrato.dadosReceita(id)).revogada).to.equal(true);
    });

    it('receita revogada não pode ser dispensada nem revogada de novo', async function () {
      const { contrato, medico, farmacia } = await loadFixture(implantar);
      const { id, hash } = await emitir(contrato, medico);
      await contrato.connect(medico).revogarReceita(id, Motivo.ErroDePrescricao);

      await expect(contrato.connect(farmacia).dispensar(id, hash)).to.be.revertedWithCustomError(
        contrato,
        'ReceitaJaRevogada',
      );
      await expect(contrato.connect(medico).revogarReceita(id, Motivo.Outro)).to.be.revertedWithCustomError(
        contrato,
        'ReceitaJaRevogada',
      );
    });

    it('receita esgotada não pode ser revogada', async function () {
      const { contrato, medico, farmacia } = await loadFixture(implantar);
      const { id, hash } = await emitir(contrato, medico);
      await contrato.connect(farmacia).dispensar(id, hash);
      await expect(contrato.connect(medico).revogarReceita(id, Motivo.Outro)).to.be.revertedWithCustomError(
        contrato,
        'ReceitaEsgotada',
      );
    });

    it('revogar receita inexistente reverte; farmácia não revoga', async function () {
      const { contrato, medico, farmacia } = await loadFixture(implantar);
      await expect(contrato.connect(medico).revogarReceita(idAleatorio(), Motivo.Outro)).to.be.revertedWithCustomError(
        contrato,
        'ReceitaInexistente',
      );
      const { id } = await emitir(contrato, medico);
      await expect(contrato.connect(farmacia).revogarReceita(id, Motivo.Outro)).to.be.revertedWithCustomError(
        contrato,
        'NaoAutorizado',
      );
    });

    it('motivo fora do enum é recusado', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      const { id } = await emitir(contrato, medico);
      await expect(contrato.connect(medico).revogarReceita(id, 4)).to.be.reverted;
    });
  });

  describe('Médico removido', function () {
    it('receitas dele retornam MedicoInativo e não podem ser dispensadas', async function () {
      const { contrato, medico, farmacia } = await loadFixture(implantar);
      const { id, hash } = await emitir(contrato, medico);
      await contrato.removerMedico(medico.address);

      expect(await contrato.statusReceita(id)).to.equal(Status.MedicoInativo);
      expect((await contrato.verificarReceita(id, hash)).restantes).to.equal(0n);
      await expect(contrato.connect(farmacia).dispensar(id, hash)).to.be.revertedWithCustomError(
        contrato,
        'MedicoInativo',
      );
      await expect(contrato.connect(medico).revogarReceita(id, Motivo.Outro)).to.be.revertedWithCustomError(
        contrato,
        'NaoAutorizado',
      );
    });

    it('reativado, as receitas ainda válidas voltam a Ativa', async function () {
      const { contrato, medico } = await loadFixture(implantar);
      const { id } = await emitir(contrato, medico);
      await contrato.removerMedico(medico.address);
      await contrato.cadastrarMedico(medico.address);
      expect(await contrato.statusReceita(id)).to.equal(Status.Ativa);
    });
  });

  describe('Hash do frontend', function () {
    it('o hash calculado com viem é igual ao do ethers e o contrato aceita os dois', async function () {
      let viem;
      try {
        viem = require(path.join(__dirname, '..', '..', 'frontend', 'node_modules', 'viem'));
      } catch {
        this.skip(); // Rode `npm ci` em frontend/ para este teste usar o viem.
      }
      const { contrato, medico, farmacia } = await loadFixture(implantar);
      const agora = await time.latest();
      const d = dadosReceita({
        validade: agora + 5 * DIA,
        tipo: Tipo.NotificacaoB,
        numeracao: 'AL-B-000123',
        paciente: 'José da Silva Ç',
        posologia: '1 comprimido à noite',
      });

      const hashViem = viem.keccak256(
        viem.encodeAbiParameters(viem.parseAbiParameters(ASSINATURA_HASH), [
          d.id,
          d.paciente,
          d.cpf,
          d.medicamento,
          d.dosagem,
          d.posologia,
          BigInt(d.validade),
          d.maxDispensacoes,
          d.tipo,
          d.numeracao,
          d.salt,
        ]),
      );
      const numeracaoViem = viem.keccak256(viem.toBytes(d.numeracao));
      expect(hashViem).to.equal(hashEthers(d));
      expect(numeracaoViem).to.equal(numeracao(d.numeracao));

      // Emitido com o hash do viem (frontend do médico) e dispensado com o do ethers.
      await contrato.connect(medico).emitirReceita(d.id, hashViem, d.validade, 1, d.tipo, numeracaoViem);
      expect((await contrato.verificarReceita(d.id, hashEthers(d))).hashConfere).to.equal(true);
      await expect(contrato.connect(farmacia).dispensar(d.id, hashEthers(d))).to.emit(contrato, 'ReceitaDispensada');
    });

    it('mudar um caractere muda o hash', async function () {
      const d = dadosReceita({ validade: 1767225600 });
      expect(hashEthers({ ...d, paciente: 'Fulano de Tai' })).to.not.equal(hashEthers(d));
      expect(hashEthers({ ...d, salt: idAleatorio() })).to.not.equal(hashEthers(d));
    });
  });
});
