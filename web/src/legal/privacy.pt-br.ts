import { PRIVACY_CONTACT_EMAIL, type LegalDocument } from './types.ts';

export const privacyPtBr: LegalDocument = {
  title: 'Aviso de Privacidade',
  updatedAt: '14 de dezembro de 2026',
  intro:
    'Este Aviso de Privacidade explica como o flashnotes trata dados pessoais no serviço hospedado em flashnotes.app, em conformidade com a Lei Geral de Proteção de Dados Pessoais (LGPD, Lei nº 13.709/2018).',
  sections: [
    {
      heading: '1. Controlador, encarregado e contato',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O controlador dos dados pessoais tratados no flashnotes.app é o projeto flashnotes. Para exercer direitos, tirar dúvidas ou relatar problemas de privacidade, use o canal abaixo:',
        },
        {
          kind: 'email',
          label: PRIVACY_CONTACT_EMAIL,
          email: PRIVACY_CONTACT_EMAIL,
        },
        {
          kind: 'paragraph',
          text: 'O encarregado de proteção de dados (DPO) atua pelo mesmo canal de contato. Você também pode apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD), pelo site https://www.gov.br/anpd.',
        },
      ],
    },
    {
      heading: '2. Abrangência',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Este aviso se aplica ao serviço hospedado em flashnotes.app. Notas criadas sem conta e os dados do modo demonstração ficam armazenados apenas no seu navegador e não são enviados ao servidor. O aviso não se aplica a sites ou serviços de terceiros.',
        },
        {
          kind: 'paragraph',
          text: 'O código-fonte do projeto é aberto sob a licença indicada no repositório. Instâncias auto-hospedadas por terceiros têm outro controlador e não são abrangidas por este aviso.',
        },
      ],
    },
    {
      heading: '3. Dados pessoais tratados',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Tratamos apenas os dados necessários para operar o serviço:',
        },
        {
          kind: 'list',
          items: [
            'Conta: endereço de e-mail, identificador de usuário, hash da senha (a senha nunca é armazenada em texto legível) e indicador de conta de demonstração.',
            'Notas e grupos: texto das notas, nomes dos grupos, identificadores, datas de criação e atualização e marcadores de exclusão usados para sincronizar a exclusão entre dispositivos.',
            'Sessão: identificador de sessão, identificador do usuário, datas de criação, última atividade e expiração, armazenados no servidor e vinculados a um cookie de sessão.',
            'Segurança e prevenção a abuso: contadores de tentativas de login e bloqueios temporários (guardados em memória), limites de requisição e logs de acesso da infraestrutura, que podem incluir endereço IP, data/hora e agente do usuário.',
            'Canal de privacidade: endereço de e-mail e conteúdo das mensagens que você nos enviar.',
            'Dados locais no navegador: banco SQLite local (OPFS) com suas notas e preferências de tema e idioma no localStorage.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Não solicitamos dados pessoais sensíveis. As notas são de sua responsabilidade: evite inserir dados sensíveis ou dados de terceiros sem base legal, e não envie segredos ou dados sensíveis pelo canal de privacidade.',
        },
      ],
    },
    {
      heading: '4. Finalidades e bases legais',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Tratamos dados pessoais nas seguintes finalidades e com as bases legais do art. 7º da LGPD:',
        },
        {
          kind: 'list',
          items: [
            'Criar e manter sua conta, salvar notas e grupos e sincronizar seus dados entre dispositivos: execução de contrato (art. 7º, V).',
            'Autenticar você, manter a sessão, aplicar limites de uso, bloquear tentativas de acesso e proteger o serviço contra abuso e fraude: legítimo interesse do controlador na segurança do serviço (art. 7º, IX) e, quando aplicável, cumprimento de obrigação legal.',
            'Atender solicitações de titulares e cumprir obrigações da LGPD: cumprimento de obrigação legal (art. 7º, II).',
            'Guardar preferências locais de tema e idioma e usar o cookie essencial de sessão: execução de contrato e legítimo interesse na operação e segurança do serviço; não há cookie de publicidade.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Não fazemos publicidade, perfilamento, análise de comportamento nem decisões automatizadas com seus dados. Se isso mudar, este aviso será atualizado e, quando exigido, pediremos consentimento.',
        },
      ],
    },
    {
      heading: '5. Cookies e armazenamento local',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Usamos um cookie essencial de sessão (nome sid, ou __Host- em produção) com atributos HttpOnly, SameSite=Lax e Secure em produção. Ele mantém você conectado por até 14 dias de vida absoluta e 3 dias de inatividade. Não usamos cookies de terceiros nem rastreadores.',
        },
        {
          kind: 'paragraph',
          text: 'No seu dispositivo, guardamos o tema e o idioma escolhidos no localStorage e um banco local para notas. Notas locais e dados do modo demonstração não são enviados ao servidor, exceto as notas sincronizadas quando você está conectado a uma conta real.',
        },
      ],
    },
    {
      heading: '6. Compartilhamento e transferência internacional',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Não vendemos nem alugamos dados pessoais. Não compartilhamos seus dados com anunciantes ou ferramentas de análise.',
        },
        {
          kind: 'paragraph',
          text: 'Nossa infraestrutura de produção (servidor, PostgreSQL e Redis) está hospedada no Brasil e é mantida pelo controlador e por operadores autorizados.',
        },
        {
          kind: 'paragraph',
          text: 'O endereço de contato de privacidade é uma caixa de e-mail do Gmail (Google LLC), que pode processar mensagens em servidores fora do Brasil. As mensagens enviadas a esse canal podem ser transferidas internacionalmente, com base no art. 33 da LGPD e nas salvaguardas contratuais do provedor. Não envie segredos ou dados sensíveis por e-mail.',
        },
        {
          kind: 'paragraph',
          text: 'Poderemos divulgar dados quando necessário para cumprir lei, ordem judicial ou proteger direitos.',
        },
      ],
    },
    {
      heading: '7. Retenção e exclusão',
      blocks: [
        {
          kind: 'list',
          items: [
            'Conta, notas, grupos e dados de sincronização: mantidos enquanto sua conta existir. Ao excluir a conta no menu da conta do aplicativo, os dados são apagados imediatamente do servidor (exclusão definitiva) e todas as sessões são encerradas, ressalvadas obrigações legais ou o exercício regular de direitos.',
            'Marcadores de exclusão de notas sincronizadas: permanecem enquanto a conta existir para propagar a exclusão entre dispositivos e são apagados com a conta.',
            'Sessões: até 3 dias de inatividade ou 14 dias no total.',
            'Contadores de segurança e limites de uso: mantidos em memória e descartados quando o serviço é reiniciado ou quando a janela expira.',
            'Mensagens enviadas ao canal de privacidade: mantidas na caixa do provedor pelo tempo necessário para atender você; nenhum prazo automático de exclusão está configurado atualmente, e as mensagens são excluídas manualmente quando não forem mais necessárias, salvo obrigação legal.',
            'Logs de acesso da infraestrutura: mantidos no servidor de produção conforme a configuração do servidor do operador, para segurança e investigação de incidentes; nenhum prazo fixo de exclusão está atualmente definido por este serviço, salvo obrigação legal.',
            'Cópias de segurança, caso existam, são mantidas conforme a configuração de backup do operador; este serviço não define atualmente um prazo fixo de retenção de cópias de segurança.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'A exclusão da conta remove os dados do servidor e apaga a cópia local salva no seu navegador neste dispositivo (banco SQLite local). Se a cópia local não puder ser removida, a conta não é excluída. Você também pode remover os dados locais a qualquer momento limpando os dados do site flashnotes.app nas configurações do navegador.',
        },
      ],
    },
    {
      heading: '8. Seus direitos',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Nos termos dos arts. 18 e 19 da LGPD, você pode solicitar:',
        },
        {
          kind: 'list',
          items: [
            'confirmação da existência de tratamento e acesso aos dados;',
            'correção de dados incompletos, inexatos ou desatualizados, incluindo a correção do e-mail da conta pelo canal de privacidade;',
            'anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade com a LGPD;',
            'portabilidade a outro fornecedor, mediante requisição expressa;',
            'informações sobre entidades com as quais compartilhamos dados e sobre a transferência internacional;',
            'revogação do consentimento, quando o tratamento se basear nele — hoje o serviço principal usa execução de contrato;',
            'informação sobre decisões automatizadas — não há decisões automatizadas.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Para exercer seus direitos, envie uma mensagem ao canal de privacidade. Confirmaremos sua identidade pelo e-mail cadastrado e responderemos nos prazos legais; confirmação e acesso são respondidos em até 15 dias (art. 19). Você também pode excluir a conta diretamente em Conta → excluir conta.',
        },
        {
          kind: 'paragraph',
          text: 'Se você não ficar satisfeito, pode reclamar à ANPD (https://www.gov.br/anpd).',
        },
      ],
    },
    {
      heading: '9. Segurança',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Adotamos medidas técnicas e administrativas para proteger os dados, incluindo: hash de senhas com scrypt; sessões em cookie HttpOnly com SameSite=Lax e Secure em produção; HTTPS na produção; expiração de sessões; revogação de sessões ao excluir a conta; proteção contra CSRF; limites de requisição e bloqueio progressivo de tentativas de login; isolamento dos dados por usuário; e controle de acesso à infraestrutura.',
        },
        {
          kind: 'paragraph',
          text: 'Nenhum sistema é totalmente seguro. Em caso de incidente de segurança relevante, seguiremos a LGPD (art. 48) e a regulamentação da ANPD, comunicando autoridades e titulares quando aplicável.',
        },
      ],
    },
    {
      heading: '10. Crianças e adolescentes',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O serviço não é direcionado a crianças menores de 12 anos. O tratamento de dados de crianças depende de consentimento específico e em destaque de pelo menos um dos pais ou responsável legal (art. 14 da LGPD). Adolescentes devem usar o serviço com orientação de seus responsáveis. Se tomarmos conhecimento de dados de menor de 12 anos sem consentimento válido, eles serão excluídos; contate-nos para solicitar.',
        },
      ],
    },
    {
      heading: '11. Alterações deste aviso',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Podemos atualizar este aviso. A data de última atualização será alterada e, em mudanças relevantes, publicaremos aviso no site ou no aplicativo. A versão vigente estará sempre disponível em flashnotes.app/privacy. Se você continuar usando o serviço após a atualização, consideraremos que tomou conhecimento da versão vigente, sem prejuízo dos seus direitos.',
        },
      ],
    },
    {
      heading: '12. Contato',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Controlador: flashnotes. Encarregado de proteção de dados e canal de privacidade:',
        },
        {
          kind: 'email',
          label: PRIVACY_CONTACT_EMAIL,
          email: PRIVACY_CONTACT_EMAIL,
        },
        {
          kind: 'paragraph',
          text: 'Use este canal para dúvidas sobre dados pessoais, exercício de direitos ou relatos de segurança e privacidade.',
        },
      ],
    },
  ],
};
