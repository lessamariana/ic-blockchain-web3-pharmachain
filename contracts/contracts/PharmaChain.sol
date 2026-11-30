// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title PharmaChain
/// @notice Autenticação e controle de receitas médicas na Ethereum.
/// @dev A receita completa viaja no QR code do paciente. Este contrato guarda
///      apenas o hash keccak256(dados + salt), o médico emissor e o status.
///      Nenhum dado pessoal ou de saúde é gravado on-chain nem em eventos.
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

    /// @dev A ordem dos campos é proposital: medico (20) + validade (8) +
    ///      maxDispensacoes (1) + dispensacoes (1) + revogada (1) = 31 bytes,
    ///      que cabem num único slot de 32 bytes.
    struct Receita {
        bytes32 hash; // slot 1
        address medico; // slot 2
        uint64 validade; // slot 2
        uint8 maxDispensacoes; // slot 2
        uint8 dispensacoes; // slot 2
        bool revogada; // slot 2
        uint64 emitidaEm; // slot 3
    }

    // ---------------------------------------------------------------------
    // Estado
    // ---------------------------------------------------------------------

    address public immutable admin;

    mapping(address => bool) public medicos;
    mapping(address => bool) public farmacias;

    mapping(bytes32 => Receita) private receitas;

    // ---------------------------------------------------------------------
    // Eventos
    // ---------------------------------------------------------------------

    event MedicoAtualizado(address indexed medico, bool ativo);
    event FarmaciaAtualizada(address indexed farmacia, bool ativa);
    event ReceitaEmitida(
        bytes32 indexed id,
        address indexed medico,
        uint64 validade,
        uint8 maxDispensacoes
    );
    event ReceitaDispensada(bytes32 indexed id, address indexed farmacia, uint8 numero);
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
    error MaxDispensacoesInvalido();
    error NaoEhEmissor();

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

    constructor() {
        admin = msg.sender;
    }

    // ---------------------------------------------------------------------
    // Administração (simula CRM e vigilância sanitária)
    // ---------------------------------------------------------------------

    function cadastrarMedico(address conta) external somenteAdmin {
        _validarNovoPapel(conta);
        if (farmacias[conta]) revert PapelConflitante();
        medicos[conta] = true;
        emit MedicoAtualizado(conta, true);
    }

    /// @notice Desativa o médico. As receitas dele passam a retornar
    ///         MedicoInativo e não podem mais ser dispensadas.
    function removerMedico(address conta) external somenteAdmin {
        medicos[conta] = false;
        emit MedicoAtualizado(conta, false);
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

    // ---------------------------------------------------------------------
    // Médico
    // ---------------------------------------------------------------------

    /// @param id              Identificador aleatório (bytes32) gerado no navegador.
    /// @param hash            keccak256 da codificação ABI dos dados da receita + salt.
    /// @param validade        Timestamp Unix a partir do qual a receita expira.
    /// @param maxDispensacoes Quantas vezes pode ser dispensada (1 = uso único).
    function emitirReceita(
        bytes32 id,
        bytes32 hash,
        uint64 validade,
        uint8 maxDispensacoes
    ) external somenteMedico {
        if (id == bytes32(0)) revert IdInvalido();
        if (hash == bytes32(0)) revert HashInvalido();
        if (receitas[id].medico != address(0)) revert ReceitaJaExiste();
        if (validade <= block.timestamp) revert ValidadeInvalida();
        if (maxDispensacoes == 0) revert MaxDispensacoesInvalido();

        receitas[id] = Receita({
            hash: hash,
            medico: msg.sender,
            validade: validade,
            maxDispensacoes: maxDispensacoes,
            dispensacoes: 0,
            revogada: false,
            emitidaEm: uint64(block.timestamp)
        });

        emit ReceitaEmitida(id, msg.sender, validade, maxDispensacoes);
    }

    /// @notice Só o médico que emitiu pode revogar. O motivo é um código,
    ///         nunca texto livre, para não vazar informação em evento público.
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
    function dispensar(bytes32 id, bytes32 hash) external somenteFarmacia receitaExiste(id) {
        Receita storage r = receitas[id];
        if (r.hash != hash) revert HashNaoConfere();

        Status s = _status(r);
        if (s == Status.Revogada) revert ReceitaJaRevogada();
        if (s == Status.Esgotada) revert ReceitaEsgotada();
        if (s == Status.Expirada) revert ReceitaExpirada();
        if (s == Status.MedicoInativo) revert MedicoInativo();

        r.dispensacoes += 1;
        emit ReceitaDispensada(id, msg.sender, r.dispensacoes);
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

    /// @notice Metadados públicos da receita (nenhum dado sensível).
    function dadosReceita(bytes32 id)
        external
        view
        receitaExiste(id)
        returns (
            address medico,
            uint64 emitidaEm,
            uint64 validade,
            uint8 maxDispensacoes,
            uint8 dispensacoes,
            bool revogada
        )
    {
        Receita storage r = receitas[id];
        return (r.medico, r.emitidaEm, r.validade, r.maxDispensacoes, r.dispensacoes, r.revogada);
    }

    /// @notice Usado pelo frontend para decidir qual painel abrir.
    function papelDe(address conta) external view returns (Papel) {
        if (conta == admin) return Papel.Admin;
        if (medicos[conta]) return Papel.Medico;
        if (farmacias[conta]) return Papel.Farmacia;
        return Papel.Nenhum;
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

    function _validarNovoPapel(address conta) private view {
        if (conta == address(0)) revert EnderecoInvalido();
        if (conta == admin) revert PapelConflitante();
    }
}
