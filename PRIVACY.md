# Aviso de Privacidade

Última atualização: 14 de dezembro de 2026

Este Aviso de Privacidade explica como o flashnotes trata dados pessoais no serviço hospedado em flashnotes.app, em conformidade com a Lei Geral de Proteção de Dados Pessoais (LGPD, Lei nº 13.709/2018).

## 1. Controlador, encarregado e contato

O controlador dos dados pessoais tratados no flashnotes.app é o projeto flashnotes. Para exercer direitos, tirar dúvidas ou relatar problemas de privacidade, use o canal abaixo:

**E-mail:** [flashnotes+devalesoficial@gmail.com](mailto:flashnotes+devalesoficial@gmail.com)

O encarregado de proteção de dados (DPO) atua pelo mesmo canal de contato. Você também pode apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD), pelo site https://www.gov.br/anpd.

## 2. Abrangência

Este aviso se aplica ao serviço hospedado em flashnotes.app. Notas criadas sem conta e os dados do modo demonstração ficam armazenados apenas no seu navegador e não são enviados ao servidor. O aviso não se aplica a sites ou serviços de terceiros.

O código-fonte do projeto é aberto sob a licença indicada no repositório. Instâncias auto-hospedadas por terceiros têm outro controlador e não são abrangidas por este aviso.

## 3. Dados pessoais tratados

Tratamos apenas os dados necessários para operar o serviço:

- Conta: endereço de e-mail, identificador de usuário, hash da senha (a senha nunca é armazenada em texto legível) e indicador de conta de demonstração.
- Notas e grupos: texto das notas, nomes dos grupos, identificadores, datas de criação e atualização e marcadores de exclusão usados para sincronizar a exclusão entre dispositivos.
- Sessão: identificador de sessão, identificador do usuário, datas de criação, última atividade e expiração, armazenados no servidor e vinculados a um cookie de sessão.
- Segurança e prevenção a abuso: contadores de tentativas de login e bloqueios temporários (guardados em memória), limites de requisição e logs de acesso da infraestrutura, que podem incluir endereço IP, data/hora e agente do usuário.
- Canal de privacidade: endereço de e-mail e conteúdo das mensagens que você nos enviar.
- Dados locais no navegador: banco SQLite local (OPFS) com suas notas e preferências de tema e idioma no localStorage.

Não solicitamos dados pessoais sensíveis. As notas são de sua responsabilidade: evite inserir dados sensíveis ou dados de terceiros sem base legal, e não envie segredos ou dados sensíveis pelo canal de privacidade.

## 4. Finalidades e bases legais

Tratamos dados pessoais nas seguintes finalidades e com as bases legais do art. 7º da LGPD:

- Criar e manter sua conta, salvar notas e grupos e sincronizar seus dados entre dispositivos: execução de contrato (art. 7º, V).
- Autenticar você, manter a sessão, aplicar limites de uso, bloquear tentativas de acesso e proteger o serviço contra abuso e fraude: legítimo interesse do controlador na segurança do serviço (art. 7º, IX) e, quando aplicável, cumprimento de obrigação legal.
- Atender solicitações de titulares e cumprir obrigações da LGPD: cumprimento de obrigação legal (art. 7º, II).
- Guardar preferências locais de tema e idioma e usar o cookie essencial de sessão: execução de contrato e legítimo interesse na operação e segurança do serviço; não há cookie de publicidade.

Não fazemos publicidade, perfilamento, análise de comportamento nem decisões automatizadas com seus dados. Se isso mudar, este aviso será atualizado e, quando exigido, pediremos consentimento.

## 5. Cookies e armazenamento local

Usamos um cookie essencial de sessão (nome sid, ou __Host- em produção) com atributos HttpOnly, SameSite=Lax e Secure em produção. Ele mantém você conectado por até 14 dias de vida absoluta e 3 dias de inatividade. Não usamos cookies de terceiros nem rastreadores.

No seu dispositivo, guardamos o tema e o idioma escolhidos no localStorage e um banco local para notas. Notas locais e dados do modo demonstração não são enviados ao servidor, exceto as notas sincronizadas quando você está conectado a uma conta real.

## 6. Compartilhamento e transferência internacional

Não vendemos nem alugamos dados pessoais. Não compartilhamos seus dados com anunciantes ou ferramentas de análise.

Nossa infraestrutura de produção (servidor, PostgreSQL e Redis) está hospedada no Brasil e é mantida pelo controlador e por operadores autorizados.

O endereço de contato de privacidade é uma caixa de e-mail do Gmail (Google LLC), que pode processar mensagens em servidores fora do Brasil. As mensagens enviadas a esse canal podem ser transferidas internacionalmente, com base no art. 33 da LGPD e nas salvaguardas contratuais do provedor. Não envie segredos ou dados sensíveis por e-mail.

Poderemos divulgar dados quando necessário para cumprir lei, ordem judicial ou proteger direitos.

## 7. Retenção e exclusão

- Conta, notas, grupos e dados de sincronização: mantidos enquanto sua conta existir. Ao excluir a conta no menu da conta do aplicativo, os dados são apagados imediatamente do servidor (exclusão definitiva) e todas as sessões são encerradas, ressalvadas obrigações legais ou o exercício regular de direitos.
- Marcadores de exclusão de notas sincronizadas: permanecem enquanto a conta existir para propagar a exclusão entre dispositivos e são apagados com a conta.
- Sessões: até 3 dias de inatividade ou 14 dias no total.
- Contadores de segurança e limites de uso: mantidos em memória e descartados quando o serviço é reiniciado ou quando a janela expira.
- Mensagens enviadas ao canal de privacidade: mantidas na caixa do provedor pelo tempo necessário para atender você; nenhum prazo automático de exclusão está configurado atualmente, e as mensagens são excluídas manualmente quando não forem mais necessárias, salvo obrigação legal.
- Logs de acesso da infraestrutura: mantidos no servidor de produção conforme a configuração do servidor do operador, para segurança e investigação de incidentes; nenhum prazo fixo de exclusão está atualmente definido por este serviço, salvo obrigação legal.
- Cópias de segurança, caso existam, são mantidas conforme a configuração de backup do operador; este serviço não define atualmente um prazo fixo de retenção de cópias de segurança.

A exclusão da conta remove os dados do servidor e apaga a cópia local salva no seu navegador neste dispositivo (banco SQLite local). Se a cópia local não puder ser removida, a conta não é excluída. Você também pode remover os dados locais a qualquer momento limpando os dados do site flashnotes.app nas configurações do navegador.

## 8. Seus direitos

Nos termos dos arts. 18 e 19 da LGPD, você pode solicitar:

- confirmação da existência de tratamento e acesso aos dados;
- correção de dados incompletos, inexatos ou desatualizados, incluindo a correção do e-mail da conta pelo canal de privacidade;
- anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade com a LGPD;
- portabilidade a outro fornecedor, mediante requisição expressa;
- informações sobre entidades com as quais compartilhamos dados e sobre a transferência internacional;
- revogação do consentimento, quando o tratamento se basear nele — hoje o serviço principal usa execução de contrato;
- informação sobre decisões automatizadas — não há decisões automatizadas.

Para exercer seus direitos, envie uma mensagem ao canal de privacidade. Confirmaremos sua identidade pelo e-mail cadastrado e responderemos nos prazos legais; confirmação e acesso são respondidos em até 15 dias (art. 19). Você também pode excluir a conta diretamente em Conta → excluir conta.

Se você não ficar satisfeito, pode reclamar à ANPD (https://www.gov.br/anpd).

## 9. Segurança

Adotamos medidas técnicas e administrativas para proteger os dados, incluindo: hash de senhas com scrypt; sessões em cookie HttpOnly com SameSite=Lax e Secure em produção; HTTPS na produção; expiração de sessões; revogação de sessões ao excluir a conta; proteção contra CSRF; limites de requisição e bloqueio progressivo de tentativas de login; isolamento dos dados por usuário; e controle de acesso à infraestrutura.

Nenhum sistema é totalmente seguro. Em caso de incidente de segurança relevante, seguiremos a LGPD (art. 48) e a regulamentação da ANPD, comunicando autoridades e titulares quando aplicável.

## 10. Crianças e adolescentes

O serviço não é direcionado a crianças menores de 12 anos. O tratamento de dados de crianças depende de consentimento específico e em destaque de pelo menos um dos pais ou responsável legal (art. 14 da LGPD). Adolescentes devem usar o serviço com orientação de seus responsáveis. Se tomarmos conhecimento de dados de menor de 12 anos sem consentimento válido, eles serão excluídos; contate-nos para solicitar.

## 11. Alterações deste aviso

Podemos atualizar este aviso. A data de última atualização será alterada e, em mudanças relevantes, publicaremos aviso no site ou no aplicativo. A versão vigente estará sempre disponível em flashnotes.app/privacy. Se você continuar usando o serviço após a atualização, consideraremos que tomou conhecimento da versão vigente, sem prejuízo dos seus direitos.

## 12. Contato

Controlador: flashnotes. Encarregado de proteção de dados e canal de privacidade:

**E-mail:** [flashnotes+devalesoficial@gmail.com](mailto:flashnotes+devalesoficial@gmail.com)

Use este canal para dúvidas sobre dados pessoais, exercício de direitos ou relatos de segurança e privacidade.

---

# Privacy Notice

Last updated: 14 December 2026

This Privacy Notice explains how flashnotes processes personal data in the hosted service at flashnotes.app, in accordance with the Brazilian General Data Protection Law (LGPD, Lei nº 13.709/2018).

## 1. Controller, data protection officer and contact

The controller of personal data processed at flashnotes.app is the flashnotes project. To exercise your rights, ask questions or report privacy issues, use the channel below:

**Email:** [flashnotes+devalesoficial@gmail.com](mailto:flashnotes+devalesoficial@gmail.com)

The data protection officer (DPO) operates through the same contact channel. You may also lodge a complaint with the Brazilian National Data Protection Authority (ANPD) at https://www.gov.br/anpd.

## 2. Scope

This notice applies to the hosted service at flashnotes.app. Notes created without an account and demo mode data stay in your browser only and are not sent to the server. This notice does not apply to third-party sites or services.

The project source code is open under the license declared in the repository. Self-hosted instances operated by third parties have a different controller and are not covered by this notice.

## 3. Personal data we process

We process only the data needed to operate the service:

- Account: email address, user identifier, password hash (the password is never stored in readable form) and demo account flag.
- Notes and groups: note text, group names, identifiers, creation and update timestamps and deletion markers used to synchronize deletions across devices.
- Session: session identifier, user identifier, creation, last activity and expiry timestamps, stored on the server and linked to a session cookie.
- Security and abuse prevention: login attempt counters and temporary lockouts (kept in memory), request rate limits and infrastructure access logs, which may include IP address, date/time and user agent.
- Privacy channel: email address and content of messages you send us.
- Local browser data: local SQLite database (OPFS) containing your notes and theme and language preferences in localStorage.

We do not request sensitive personal data. You are responsible for your notes: avoid entering sensitive data or third-party data without a legal basis, and do not send secrets or sensitive data through the privacy channel.

## 4. Purposes and legal bases

We process personal data for the following purposes under the legal bases in art. 7 of the LGPD:

- Create and maintain your account, save notes and groups and synchronize your data across devices: performance of a contract (art. 7, V).
- Authenticate you, maintain your session, enforce usage limits, lock out repeated access attempts and protect the service against abuse and fraud: legitimate interests of the controller in service security (art. 7, IX) and, where applicable, compliance with a legal obligation.
- Respond to data subject requests and comply with LGPD obligations: compliance with a legal obligation (art. 7, II).
- Store local theme and language preferences and use the essential session cookie: performance of a contract and legitimate interests in operating and securing the service; there are no advertising cookies.

We do not run advertising, profiling, behavior analysis or automated decisions with your data. If that changes, this notice will be updated and we will request consent where required.

## 5. Cookies and local storage

We use one essential session cookie (named sid, or __Host- in production) with HttpOnly, SameSite=Lax and Secure in production. It keeps you signed in for up to 14 days absolute lifetime and 3 days of inactivity. We do not use third-party cookies or trackers.

On your device, we store your selected theme and language in localStorage and a local database for notes. Local notes and demo mode data are not sent to the server, except notes synchronized while you are signed in to a real account.

## 6. Sharing and international transfer

We do not sell or rent personal data. We do not share your data with advertisers or analytics tools.

Our production infrastructure (server, PostgreSQL and Redis) is hosted in Brazil and maintained by the controller and authorized operators.

The privacy contact address is a Gmail mailbox (Google LLC), which may process messages on servers outside Brazil. Messages sent to this channel may be transferred internationally under art. 33 of the LGPD and the provider contractual safeguards. Do not send secrets or sensitive data by email.

We may disclose data when necessary to comply with law, a court order or to protect rights.

## 7. Retention and deletion

- Account, notes, groups and sync data: kept while your account exists. When you delete the account from the app account menu, server data is deleted immediately (permanent deletion) and all sessions are ended, subject to legal obligations or the regular exercise of rights.
- Sync deletion markers: kept while the account exists to propagate deletions across devices and deleted with the account.
- Sessions: up to 3 days of inactivity or 14 days total.
- Security counters and usage limits: kept in memory and discarded when the service restarts or the window expires.
- Messages sent to the privacy channel: kept in the provider mailbox for as long as needed to respond to you; no automatic deletion period is currently set, and messages are deleted manually when no longer needed, subject to legal obligations.
- Infrastructure access logs: kept on the production server under the operator server configuration for security and incident investigation; no fixed deletion period is currently set by this service, subject to legal obligations.
- Backups, if any exist, are kept under the operator backup configuration; this service does not currently set a fixed backup retention period.

Deleting your account removes server data and wipes the local copy saved in your browser on this device (local SQLite database). If the local copy cannot be removed, the account is not deleted. You can also remove local data at any time by clearing flashnotes.app site data in your browser settings.

## 8. Your rights

Under arts. 18 and 19 of the LGPD, you may request:

- confirmation that processing exists and access to your data;
- correction of incomplete, inaccurate or outdated data, including correcting the account email through the privacy channel;
- anonymization, blocking or erasure of unnecessary, excessive or unlawfully processed data;
- portability to another provider upon an express request;
- information about entities with which we share data and about international transfer;
- revocation of consent where processing relies on it — the core service currently relies on contract performance;
- information about automated decisions — there are no automated decisions.

To exercise your rights, send a message to the privacy channel. We will verify your identity through the registered email and respond within the legal deadlines; confirmation and access are answered within 15 days (art. 19). You can also delete your account directly under Account → delete account.

If you are not satisfied, you may complain to ANPD (https://www.gov.br/anpd).

## 9. Security

We adopt technical and administrative measures to protect data, including: scrypt password hashing; session cookies with HttpOnly, SameSite=Lax and Secure in production; HTTPS in production; session expiry; session revocation when an account is deleted; CSRF protection; request rate limits and progressive login lockout; per-user data isolation; and infrastructure access controls.

No system is completely secure. In the event of a relevant security incident, we will follow the LGPD (art. 48) and ANPD regulations, notifying authorities and data subjects where applicable.

## 10. Children and adolescents

The service is not directed to children under 12. Processing children's data requires specific and highlighted consent from at least one parent or legal guardian (art. 14 of the LGPD). Adolescents should use the service with guidance from their guardians. If we learn of data from a child under 12 without valid consent, it will be deleted; contact us to request it.

## 11. Changes to this notice

We may update this notice. The last updated date will change and, for material changes, we will post a notice on the site or app. The current version is always available at flashnotes.app/privacy. Continuing to use the service after an update means you acknowledge the current version, without prejudice to your rights.

## 12. Contact

Controller: flashnotes. Data protection officer and privacy channel:

**Email:** [flashnotes+devalesoficial@gmail.com](mailto:flashnotes+devalesoficial@gmail.com)

Use this channel for personal data questions, exercising your rights or reporting security and privacy issues.
