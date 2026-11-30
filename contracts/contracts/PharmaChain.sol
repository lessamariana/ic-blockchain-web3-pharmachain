// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title PharmaChain
/// @notice Autenticação e controle de receitas médicas na Ethereum.
/// @dev A receita completa viaja no QR code do paciente. Este contrato guarda
///      apenas o hash keccak256(dados + salt), o médico emissor, o tipo e o status.
///      Nenhum dado pessoal ou de saúde do paciente é gravado on-chain nem em eventos.
///
///      Receitas de medicamentos controlados (Portaria SVS/MS 344/1998, RDC 471/2021
///      e RDC 1.000/2025) seguem regras por tipo: validade máxima, número máximo de
///      dispensações, numeração obrigatória e habilitação do prescritor. As regras
///      ficam num mapping editável pelo admin, porque a norma muda com frequência.
contract PharmaChain {
    // ---------------------------------------------------------------------
    // Tipos
    // ---------------------------------------------------------------------

    enum Papel {
        Nenhum,
        Admin,
        Medico,
        Farmacia
    }

    enum Status {
        Inexistente,
        Ativa,
        Esgotada,
        Revogada,
        Expirada,
        MedicoInativo
    }

    /// @dev Codificado como uint8 na ABI. Valores fora da faixa são recusados
    ///      automaticamente pelo decodificador.
    enum MotivoRevogacao {
        ErroDePrescricao,
        TrocaDeMedicamento,
        SolicitacaoDoPaciente,
        Outro
    }

    /// @dev Tipos de receita. A ordem define o bit de cada tipo na máscara de
    ///      habilitação do médico (bit = 1 << uint8(tipo)). Novos tipos só podem
    ///      ser adicionados no fim.
    enum TipoReceita {
        Simples, //              receita comum, sem controle especial
        Antimicrobiano, //       RDC 471/2021 (inclui uso contínuo)
        ControleEspecial, //     listas C1 e C5 da Portaria 344/98
        NotificacaoA, //         amarela: listas A1, A2 e A3
        NotificacaoB, //         azul: lista B1
        NotificacaoB2, //        azul: lista B2 (anorexígenos)
        Retinoide, //            notificação especial: lista C2
        Talidomida //            notificação especial: lista C3
    }

    /// @dev A ordem dos campos é proposital: medico (20) + validade (8) +
    ///      maxDispensacoes (1) + dispensacoes (1) + revogada (1) + tipo (1)
    ///      = 32 bytes, que cabem exatamente num slot.
    struct Receita {
        bytes32 hash; // slot 1
        address medico; // slot 2
        uint64 validade; // slot 2
        uint8 maxDispensacoes; // slot 2
        uint8 dispensacoes; // slot 2
        bool revogada; // slot 2
        TipoReceita tipo; // slot 2
        uint64 emitidaEm; // slot 3
        bytes32 numeracao; // slot 4 (zero quando o tipo não exige numeração)
    }

    /// @dev Regra aplicada na emissão de cada tipo de receita.
    struct Regra {
        uint64 validadeMaxima; // segundos a partir da emissão
        uint8 maxDispensacoes; // teto para o maxDispensacoes informado pelo médico
        bool exigeNumeracao; // numeração da vigilância sanitária (SNCR)
    }

    // ---------------------------------------------------------------------
    // Estado
    // ---------------------------------------------------------------------

    address public immutable admin;

    mapping(address => bool) public medicos;
    mapping(address => bool) public farmacias;

    /// @notice Máscara de bits com os tipos de receita que cada médico pode emitir.
    mapping(address => uint256) public tiposPermitidos;

    mapping(TipoReceita => Regra) public regras;

    /// @notice Numerações já utilizadas, para que a mesma não sirva em duas receitas.
    mapping(bytes32 => bool) public numeracaoUsada;

    mapping(bytes32 => Receita) private receitas;

    /// @dev Tipos liberados automaticamente no cadastro do médico. Notificação A,
    ///      retinoides e talidomida exigem habilitação explícita do admin, porque
    ///      dependem de cadastro do prescritor na vigilância sanitária.
    uint256 public constant TIPOS_PADRAO = (uint256(1) << uint8(TipoReceita.Simples)) |
        (uint256(1) << uint8(TipoReceita.Antimicrobiano)) |
        (uint256(1) << uint8(TipoReceita.ControleEspecial)) |
        (uint256(1) << uint8(TipoReceita.NotificacaoB)) |
        (uint256(1) << uint8(TipoReceita.NotificacaoB2));

    // ---------------------------------------------------------------------
    // Eventos
    // ---------------------------------------------------------------------

    event MedicoAtualizado(address indexed medico, bool ativo);
    event TiposMedicoAtualizados(address indexed medico, uint256 mascara);
    event FarmaciaAtualizada(address indexed farmacia, bool ativa);
    event RegraAtualizada(
        TipoReceita indexed tipo,
        uint64 validadeMaxima,
        uint8 maxDispensacoes,
        bool exigeNumeracao
    );
    event ReceitaEmitida(
        bytes32 indexed id,
        address indexed medico,
        TipoReceita tipo,
        uint64 validade,
        uint8 maxDispensacoes
    );
    event ReceitaDispensada(
        bytes32 indexed id,
        address indexed farmacia,
        TipoReceita tipo,
        uint8 numero
    );
    event ReceitaRevogada(bytes32 indexed id, address indexed medico, MotivoRevogacao motivo);

    // ---------------------------------------------------------------------
    // Erros
    // ---------------------------------------------------------------------

    error NaoAutorizado();
    error EnderecoInvalido();
    error PapelConflitante();
    error IdInvalido();
    error HashInvalido();
    error ReceitaJaExiste();
    error ReceitaInexistente();
    error HashNaoConfere();
    error ReceitaJaRevogada();
    error ReceitaExpirada();
    error ReceitaEsgotada();
    error MedicoInativo();
    error ValidadeInvalida();
    error ValidadeAcimaDoPermitido();
    error MaxDispensacoesInvalido();
    error NaoEhEmissor();
    error TipoNaoPermitido();
    error NumeracaoObrigatoria();
    error NumeracaoJaUtilizada();
    error RegraInvalida();

    // ---------------------------------------------------------------------
    // Modifiers
    // ---------------------------------------------------------------------

    modifier somenteAdmin() {
        if (msg.sender != admin) revert NaoAutorizado();
        _;
    }

    modifier somenteMedico() {
        if (!medicos[msg.sender]) revert NaoAutorizado();
        _;
    }

    modifier somenteFarmacia() {
        if (!farmacias[msg.sender]) revert NaoAutorizado();
        _;
    }

    modifier receitaExiste(bytes32 id) {
        if (receitas[id].medico == address(0)) revert ReceitaInexistente();
        _;
    }

    // ---------------------------------------------------------------------
    // Construtor
    // ---------------------------------------------------------------------

    /// @dev Valores iniciais baseados na Portaria 344/98 e na RDC 471/2021.
    ///      Conferir com o texto consolidado da RDC 1.000/2025 antes do deploy
    ///      e ajustar com definirRegra se algo tiver mudado.
    constructor() {
        admin = msg.sender;

        _definirRegra(TipoReceita.Simples, 365 days, type(uint8).max, false);
        // Antimicrobiano: receita vale 10 dias, mas o uso contínuo pode chegar a
        // 90 dias. O contrato aplica o teto de 90; o frontend aplica os 10 dias
        // quando a receita não é de uso contínuo.
        _definirRegra(TipoReceita.Antimicrobiano, 90 days, 3, false);
        _definirRegra(TipoReceita.ControleEspecial, 30 days, 1, false);
        _definirRegra(TipoReceita.NotificacaoA, 30 days, 1, true);
        _definirRegra(TipoReceita.NotificacaoB, 30 days, 1, true);
        _definirRegra(TipoReceita.NotificacaoB2, 30 days, 1, true);
        _definirRegra(TipoReceita.Retinoide, 30 days, 1, true);
        _definirRegra(TipoReceita.Talidomida, 20 days, 1, true);
    }

    // ---------------------------------------------------------------------
    // Administração (simula CRM e vigilância sanitária)
    // ---------------------------------------------------------------------

    /// @notice Cadastra o médico com os tipos padrão (TIPOS_PADRAO).
    function cadastrarMedico(address conta) external somenteAdmin {
        _validarNovoPapel(conta);
        if (farmacias[conta]) revert PapelConflitante();
        medicos[conta] = true;
        tiposPermitidos[conta] = TIPOS_PADRAO;
        emit MedicoAtualizado(conta, true);
        emit TiposMedicoAtualizados(conta, TIPOS_PADRAO);
    }

    /// @notice Desativa o médico. As receitas dele passam a retornar
    ///         MedicoInativo e não podem mais ser dispensadas.
    function removerMedico(address conta) external somenteAdmin {
        medicos[conta] = false;
        emit MedicoAtualizado(conta, false);
    }

    /// @notice Define quais tipos de receita o médico pode emitir.
    /// @param mascara Bit (uint256(1) << uint8(tipo)) ligado para cada tipo permitido.
    function definirTiposMedico(address conta, uint256 mascara) external somenteAdmin {
        if (!medicos[conta]) revert NaoAutorizado();
        tiposPermitidos[conta] = mascara;
        emit TiposMedicoAtualizados(conta, mascara);
    }

    function cadastrarFarmacia(address conta) external somenteAdmin {
        _validarNovoPapel(conta);
        if (medicos[conta]) revert PapelConflitante();
        farmacias[conta] = true;
        emit FarmaciaAtualizada(conta, true);
    }

    function removerFarmacia(address conta) external somenteAdmin {
        farmacias[conta] = false;
        emit FarmaciaAtualizada(conta, false);
    }

    /// @notice Atualiza a regra de um tipo de receita. Vale só para receitas
    ///         emitidas depois da mudança.
    function definirRegra(
        TipoReceita tipo,
        uint64 validadeMaxima,
        uint8 maxDispensacoes,
        bool exigeNumeracao
    ) external somenteAdmin {
        _definirRegra(tipo, validadeMaxima, maxDispensacoes, exigeNumeracao);
    }

    // ---------------------------------------------------------------------
    // Médico
    // ---------------------------------------------------------------------

    /// @param id              Identificador aleatório (bytes32) gerado no navegador.
    /// @param hash            keccak256 da codificação ABI dos dados da receita + salt.
    /// @param validade        Timestamp Unix a partir do qual a receita expira.
    /// @param maxDispensacoes Quantas vezes pode ser dispensada (1 = uso único).
    /// @param tipo            Tipo da receita (define as regras aplicadas).
    /// @param numeracao       keccak256 do número da notificação dado pela vigilância
    ///                        sanitária, ou zero se o tipo não exige numeração.
    function emitirReceita(
        bytes32 id,
        bytes32 hash,
        uint64 validade,
        uint8 maxDispensacoes,
        TipoReceita tipo,
        bytes32 numeracao
    ) external somenteMedico {
        if (id == bytes32(0)) revert IdInvalido();
        if (hash == bytes32(0)) revert HashInvalido();
        if (receitas[id].medico != address(0)) revert ReceitaJaExiste();
        if (tiposPermitidos[msg.sender] & (uint256(1) << uint8(tipo)) == 0) revert TipoNaoPermitido();

        Regra memory regra = regras[tipo];
        if (validade <= block.timestamp) revert ValidadeInvalida();
        if (validade > block.timestamp + regra.validadeMaxima) revert ValidadeAcimaDoPermitido();
        if (maxDispensacoes == 0 || maxDispensacoes > regra.maxDispensacoes) {
            revert MaxDispensacoesInvalido();
        }

        if (numeracao != bytes32(0)) {
            if (numeracaoUsada[numeracao]) revert NumeracaoJaUtilizada();
            numeracaoUsada[numeracao] = true;
        } else if (regra.exigeNumeracao) {
            revert NumeracaoObrigatoria();
        }

        receitas[id] = Receita({
            hash: hash,
            medico: msg.sender,
            validade: validade,
            maxDispensacoes: maxDispensacoes,
            dispensacoes: 0,
            revogada: false,
            tipo: tipo,
            emitidaEm: uint64(block.timestamp),
            numeracao: numeracao
        });

        emit ReceitaEmitida(id, msg.sender, tipo, validade, maxDispensacoes);
    }

    /// @notice Só o médico que emitiu pode revogar. O motivo é um código,
    ///         nunca texto livre, para não vazar informação em evento público.
    /// @dev A numeração de uma receita revogada continua marcada como usada,
    ///      como acontece com um talão de notificação cancelado.
    function revogarReceita(bytes32 id, MotivoRevogacao motivo)
        external
        somenteMedico
        receitaExiste(id)
    {
        Receita storage r = receitas[id];
        if (r.medico != msg.sender) revert NaoEhEmissor();
        if (r.revogada) revert ReceitaJaRevogada();
        if (r.dispensacoes >= r.maxDispensacoes) revert ReceitaEsgotada();

        r.revogada = true;
        emit ReceitaRevogada(id, msg.sender, motivo);
    }

    // ---------------------------------------------------------------------
    // Farmácia
    // ---------------------------------------------------------------------

    /// @notice Registra uma dispensação. Exige o hash, e não só o ID, para que
    ///         a farmácia só consiga dispensar com o QR original em mãos.
    ///         Quando o contador chega ao máximo, a receita fica Esgotada: é a
    ///         retenção digital, nenhuma outra farmácia consegue usá-la de novo.
    function dispensar(bytes32 id, bytes32 hash) external somenteFarmacia receitaExiste(id) {
        Receita storage r = receitas[id];
        if (r.hash != hash) revert HashNaoConfere();

        Status s = _status(r);
        if (s == Status.Revogada) revert ReceitaJaRevogada();
        if (s == Status.Esgotada) revert ReceitaEsgotada();
        if (s == Status.Expirada) revert ReceitaExpirada();
        if (s == Status.MedicoInativo) revert MedicoInativo();

        r.dispensacoes += 1;
        emit ReceitaDispensada(id, msg.sender, r.tipo, r.dispensacoes);
    }

    // ---------------------------------------------------------------------
    // Consultas (sem custo de gas quando chamadas de fora)
    // ---------------------------------------------------------------------

    /// @notice Verificação completa feita pela farmácia ou pela tela pública.
    /// @return status      Status atual da receita.
    /// @return hashConfere Se o hash recalculado a partir do QR bate com o registrado.
    /// @return medico      Endereço do médico emissor.
    /// @return restantes   Dispensações ainda permitidas (0 se não estiver Ativa).
    function verificarReceita(bytes32 id, bytes32 hash)
        external
        view
        returns (Status status, bool hashConfere, address medico, uint8 restantes)
    {
        Receita storage r = receitas[id];
        if (r.medico == address(0)) {
            return (Status.Inexistente, false, address(0), 0);
        }
        status = _status(r);
        hashConfere = r.hash == hash;
        medico = r.medico;
        restantes = status == Status.Ativa ? r.maxDispensacoes - r.dispensacoes : 0;
    }

    /// @notice Status sem precisar do hash.
    function statusReceita(bytes32 id) external view returns (Status) {
        Receita storage r = receitas[id];
        if (r.medico == address(0)) return Status.Inexistente;
        return _status(r);
    }

    /// @notice Metadados públicos da receita (nenhum dado do paciente).
    /// @dev A farmácia deve conferir se keccak256(número do QR) == numeracao.
    function dadosReceita(bytes32 id)
        external
        view
        receitaExiste(id)
        returns (
            address medico,
            TipoReceita tipo,
            uint64 emitidaEm,
            uint64 validade,
            uint8 maxDispensacoes,
            uint8 dispensacoes,
            bool revogada,
            bytes32 numeracao
        )
    {
        Receita storage r = receitas[id];
        return (
            r.medico,
            r.tipo,
            r.emitidaEm,
            r.validade,
            r.maxDispensacoes,
            r.dispensacoes,
            r.revogada,
            r.numeracao
        );
    }

    /// @notice Usado pelo frontend para decidir qual painel abrir.
    function papelDe(address conta) external view returns (Papel) {
        if (conta == admin) return Papel.Admin;
        if (medicos[conta]) return Papel.Medico;
        if (farmacias[conta]) return Papel.Farmacia;
        return Papel.Nenhum;
    }

    /// @notice Se o médico está ativo e habilitado para emitir o tipo.
    function podeEmitir(address conta, TipoReceita tipo) external view returns (bool) {
        return medicos[conta] && tiposPermitidos[conta] & (uint256(1) << uint8(tipo)) != 0;
    }

    // ---------------------------------------------------------------------
    // Internas
    // ---------------------------------------------------------------------

    /// @dev Ordem de prioridade: Revogada > Esgotada > Expirada > MedicoInativo > Ativa.
    ///      Expirada é calculada na leitura; não precisa de transação.
    function _status(Receita storage r) private view returns (Status) {
        if (r.revogada) return Status.Revogada;
        if (r.dispensacoes >= r.maxDispensacoes) return Status.Esgotada;
        if (block.timestamp > r.validade) return Status.Expirada;
        if (!medicos[r.medico]) return Status.MedicoInativo;
        return Status.Ativa;
    }

    function _definirRegra(
        TipoReceita tipo,
        uint64 validadeMaxima,
        uint8 maxDispensacoes,
        bool exigeNumeracao
    ) private {
        if (validadeMaxima == 0 || maxDispensacoes == 0) revert RegraInvalida();
        regras[tipo] = Regra(validadeMaxima, maxDispensacoes, exigeNumeracao);
        emit RegraAtualizada(tipo, validadeMaxima, maxDispensacoes, exigeNumeracao);
    }

    function _validarNovoPapel(address conta) private view {
        if (conta == address(0)) revert EnderecoInvalido();
        if (conta == admin) revert PapelConflitante();
    }
}
