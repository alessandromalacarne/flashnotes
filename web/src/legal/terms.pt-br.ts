import { PRIVACY_CONTACT_EMAIL, type LegalDocument } from './types.ts';

export const termsPtBr: LegalDocument = {
  title: 'Termos de Uso',
  updatedAt: '14 de dezembro de 2026',
  intro:
    'Estes Termos de Uso regulam o uso do serviço hospedado em flashnotes.app, operado pelo projeto flashnotes. Ao criar uma conta ou usar o serviço, você concorda com estes termos e com o Aviso de Privacidade.',
  sections: [
    {
      heading: '1. Serviço',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O flashnotes permite capturar notas curtas terminadas com um ou mais marcadores @grupo, organizar notas por grupo e sincronizar seus dados entre dispositivos quando você usa uma conta real. O serviço hospedado é operado no Brasil.',
        },
        {
          kind: 'paragraph',
          text: 'O código-fonte do projeto é disponibilizado sob a licença indicada no repositório. Estes termos se aplicam apenas ao serviço hospedado em flashnotes.app, não a instâncias auto-hospedadas por terceiros.',
        },
      ],
    },
    {
      heading: '2. Elegibilidade e conta',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Você deve ter capacidade legal para celebrar estes termos ou usar o serviço com consentimento e supervisão de pai, mãe ou responsável legal. O serviço não é destinado a crianças menores de 12 anos.',
        },
        {
          kind: 'list',
          items: [
            'Informe um endereço de e-mail válido e mantenha seus dados de conta atualizados.',
            'Mantenha sua senha em sigilo e não compartilhe sua conta. Avise-nos imediatamente pelo canal de privacidade se suspeitar de uso não autorizado.',
            'Você é responsável pelas atividades realizadas na sua conta enquanto ela estiver ativa, salvo uso não autorizado comprovadamente alheio à sua conduta.',
          ],
        },
      ],
    },
    {
      heading: '3. Conteúdo do usuário',
      blocks: [
        {
          kind: 'list',
          items: [
            'As notas e demais conteúdos que você cria são seus. Você mantém a titularidade sobre eles.',
            'Você nos concede uma licença limitada, não exclusiva e gratuita para hospedar, armazenar, sincronizar, transmitir e exibir seu conteúdo apenas para operar o serviço.',
            'Você declara ter o direito de usar o conteúdo que envia e é responsável por ele, inclusive por dados pessoais de terceiros que eventualmente inclua em notas. Não insira conteúdo ilícito, ofensivo, malicioso ou que viole direitos de terceiros.',
            'O conteúdo fica sujeito ao Aviso de Privacidade. A cópia local no navegador permanece neste dispositivo enquanto você usa o espaço de trabalho; excluir sua conta remove a cópia da conta deste dispositivo.',
          ],
        },
      ],
    },
    {
      heading: '4. Uso aceitável',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Você concorda em não:',
        },
        {
          kind: 'list',
          items: [
            'usar o serviço para atividades ilícitas, abusivas, fraudulentas ou que violem direitos de terceiros;',
            'tentar acessar contas, dados ou sistemas sem autorização, nem contornar limites de requisição, autenticação ou proteção contra abuso;',
            'sobrecarregar, interromper ou comprometer a segurança e a disponibilidade do serviço;',
            'distribuir malware ou conteúdo malicioso;',
            'revender, raspar ou explorar comercialmente o serviço sem autorização, ressalvados os direitos previstos na licença de código aberto e na legislação aplicável.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Podemos investigar violações e suspender ou encerrar contas que comprometam o serviço ou violem estes termos ou a lei.',
        },
      ],
    },
    {
      heading: '5. Disponibilidade, garantias e responsabilidade',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O serviço é fornecido no estado em que se encontra e conforme disponível, sem garantia de funcionamento ininterrupto, livre de erros ou de preservação permanente dos dados. Recomendamos que você mantenha cópias próprias das notas importantes.',
        },
        {
          kind: 'paragraph',
          text: 'Podemos alterar, suspender ou descontinuar funcionalidades do serviço. Na extensão permitida pela lei aplicável, não seremos responsáveis por danos indiretos, lucros cessantes ou perda de dados decorrentes do uso do serviço. Nada nestes termos exclui direitos imperativos do consumidor nem responsabilidade por dolo ou culpa grave.',
        },
      ],
    },
    {
      heading: '6. Suspensão e encerramento',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Você pode encerrar sua conta a qualquer momento em Conta → excluir conta ou pelo canal de privacidade. Podemos suspender ou encerrar o acesso em caso de violação destes termos, risco de segurança, exigência legal ou necessidade de proteger o serviço e outros usuários, com aviso quando possível.',
        },
        {
          kind: 'paragraph',
          text: 'Após o encerramento, os dados serão tratados conforme o Aviso de Privacidade. As disposições sobre responsabilidade, propriedade intelectual e legislação aplicável continuam válidas após o término.',
        },
      ],
    },
    {
      heading: '7. Privacidade',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O tratamento de dados pessoais é descrito no Aviso de Privacidade, disponível em flashnotes.app/privacy. O controlador é o projeto flashnotes e o encarregado de proteção de dados atende pelo canal de privacidade:',
        },
        {
          kind: 'email',
          label: PRIVACY_CONTACT_EMAIL,
          email: PRIVACY_CONTACT_EMAIL,
        },
        {
          kind: 'paragraph',
          text: 'Você pode exercer os direitos previstos na LGPD por esse canal, conforme descrito no Aviso de Privacidade.',
        },
      ],
    },
    {
      heading: '8. Alterações destes termos',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Podemos atualizar estes termos. A data de última atualização será alterada e, em mudanças relevantes, publicaremos aviso no site ou no aplicativo. Se você continuar usando o serviço após a entrada em vigor da nova versão, consideraremos que você a aceitou. Se não concordar, interrompa o uso e exclua sua conta.',
        },
      ],
    },
    {
      heading: '9. Propriedade intelectual',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O nome flashnotes, a marca, o design e o conteúdo do site e do aplicativo pertencem ao projeto flashnotes, exceto as notas e conteúdos criados por você. O código-fonte segue a licença declarada no repositório do projeto.',
        },
      ],
    },
    {
      heading: '10. Legislação aplicável e contato',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Estes termos são regidos pelas leis da República Federativa do Brasil. Ficam ressalvadas as regras de competência e os direitos imperativos aplicáveis às relações de consumo. Para dúvidas sobre estes termos, use o canal de contato:',
        },
        {
          kind: 'email',
          label: PRIVACY_CONTACT_EMAIL,
          email: PRIVACY_CONTACT_EMAIL,
        },
      ],
    },
  ],
};
