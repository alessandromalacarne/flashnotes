export const ptBR = {
  nav: {
    main: 'Principal',
    account: 'Conta',
    note: 'nota',
    groups: 'grupos',
    signIn: 'entrar',
    signOut: 'sair',
    language: 'Idioma',
    savedOnDevice: 'salvo neste dispositivo',
  },
  action: {
    signIn: 'entrar',
    createAccount: 'criar uma conta',
    writeNote: 'escrever uma nota',
  },
  auth: {
    email: 'Email',
    password: 'Senha',
    somethingWentWrong: 'Algo deu errado',
  },
  login: {
    title: 'Entrar no flashnotes',
    subtitle:
      'As notas locais ficam neste dispositivo. A sincronização com o servidor ainda não está disponível.',
    submit: 'Entrar',
    footerPrefix: 'Novo por aqui?',
  },
  signup: {
    title: 'Crie seu flashnotes',
    subtitle:
      'As notas são salvas neste dispositivo. A sincronização com o servidor ainda não está disponível.',
    submit: 'Criar conta',
    passwordHint: 'Pelo menos {{min}} caracteres.',
    passwordTooShort: 'Use pelo menos {{min}} caracteres',
    footerPrefix: 'Já tem uma conta?',
  },
  landing: {
    tryFlashnotes: 'Experimente o flashnotes',
    eyebrow: 'notas · grupos · zero atrito',
    heroTitle: 'Capture ideias em segundos.',
    heroSubtitle: 'Encontre-as mais tarde por grupo.',
    heroBodyStart:
      'o flashnotes é uma pequena caixa de entrada para o seu cérebro. Escreva um pensamento, termine-o com',
    groupMarker: '@group',
    heroBodyEnd:
      ', pressione Shift+Enter. Encontre-o mais tarde sem organizar uma única pasta.',
    saveNote:
      'Salvo neste dispositivo. A sincronização com o servidor ainda não está disponível.',
    browseGroups: 'veja seus grupos',
    noFolders: 'Sem pastas. Sem títulos. Sem botão de salvar.',
    featureOneTitle: 'Escreva. Shift+Enter. Pronto.',
    featureOneBody:
      'O compositor é o aplicativo inteiro. Um campo, um atalho, e o pensamento sai da sua cabeça.',
    featureTwoTitle: 'Grupos, não pastas',
    featureTwoBody:
      'Termine uma nota com @casa ou @trabalho. Um pensamento pode entrar em mais de um grupo ao mesmo tempo.',
    featureThreeTitle: 'Texto simples que dura',
    featureThreeBody:
      'O conteúdo é salvo sem os marcadores. Exporte um grupo quando quiser transformar notas em texto.',
    footerCapture: 'flashnotes — capture agora, organize depois.',
    footerBuilt: 'feito para pessoas que pensam em fragmentos.',
  },
  composer: {
    newNote: 'Nova nota',
    placeholder: 'Escreva o que tem em mente... e termine com um @grupo',
    writeSomething: 'Escreva algo antes de enviar',
    couldNotSend: 'Não foi possível enviar a nota',
    saved: 'nota salva',
    hintTouch: 'Termine com pelo menos um @grupo',
    hintDesktop: 'Shift+Enter envia · termine com pelo menos um @grupo',
    submit: 'Nota',
  },
  demo: {
    label: 'Modo demo',
    description:
      'Modo demo: as notas ficam neste navegador e são removidas ao sair.',
    reset: 'Redefinir',
    cancel: 'Cancelar',
    resetData: 'Redefinir dados da demo',
    failed: 'Não foi possível redefinir a demo',
  },
  tryDemo: {
    label: 'Experimentar demo',
    failed: 'Não foi possível iniciar a demo',
  },
  group: {
    count_one: '{{count}} nota',
    count_other: '{{count}} notas',
    cardLabel: '@{{name}} ({{notes}})',
    delete: 'Excluir o grupo @{{name}}',
  },
  note: {
    edit: 'Editar nota',
    save: 'Salvar',
    cancel: 'Cancelar',
    confirmDelete: 'Confirmar exclusão',
    confirmQuestion: 'confirmar?',
    delete: 'Excluir nota',
    updateFailed: 'Não foi possível atualizar a nota',
    removeGroupFailed: 'Não foi possível remover o grupo',
    deleteFailed: 'Não foi possível excluir a nota',
  },
  account: {
    delete: 'excluir conta',
    confirmDelete: 'Confirmar exclusão',
    cancel: 'Cancelar',
    deleteFailed: 'Não foi possível excluir a conta',
  },
  groupsPage: {
    title: 'grupos',
    loading: 'carregando grupos…',
    empty: 'Ainda não há grupos.',
    emptyTail: 'para criar o primeiro.',
    loadFailed: 'Não foi possível carregar os grupos',
    deleteFailed: 'Não foi possível excluir o grupo',
  },
  groupNotesPage: {
    loading: 'carregando notas…',
    empty: 'Ainda não há notas com @{{group}}.',
    emptyTail: 'para adicionar a primeira.',
    loadFailed: 'Não foi possível carregar as notas',
  },
} as const;
