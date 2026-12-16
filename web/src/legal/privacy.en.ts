import { PRIVACY_CONTACT_EMAIL, type LegalDocument } from './types.ts';

export const privacyEn: LegalDocument = {
  title: 'Privacy Notice',
  updatedAt: '14 December 2026',
  intro:
    'This Privacy Notice explains how flashnotes processes personal data in the hosted service at flashnotes.app, in accordance with the Brazilian General Data Protection Law (LGPD, Lei nº 13.709/2018).',
  sections: [
    {
      heading: '1. Controller, data protection officer and contact',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The controller of personal data processed at flashnotes.app is the flashnotes project. To exercise your rights, ask questions or report privacy issues, use the channel below:',
        },
        {
          kind: 'email',
          label: PRIVACY_CONTACT_EMAIL,
          email: PRIVACY_CONTACT_EMAIL,
        },
        {
          kind: 'paragraph',
          text: 'The data protection officer (DPO) operates through the same contact channel. You may also lodge a complaint with the Brazilian National Data Protection Authority (ANPD) at https://www.gov.br/anpd.',
        },
      ],
    },
    {
      heading: '2. Scope',
      blocks: [
        {
          kind: 'paragraph',
          text: 'This notice applies to the hosted service at flashnotes.app. Notes created without an account and demo mode data stay in your browser only and are not sent to the server. This notice does not apply to third-party sites or services.',
        },
        {
          kind: 'paragraph',
          text: 'The project source code is open under the license declared in the repository. Self-hosted instances operated by third parties have a different controller and are not covered by this notice.',
        },
      ],
    },
    {
      heading: '3. Personal data we process',
      blocks: [
        {
          kind: 'paragraph',
          text: 'We process only the data needed to operate the service:',
        },
        {
          kind: 'list',
          items: [
            'Account: email address, user identifier, password hash (the password is never stored in readable form) and demo account flag.',
            'Notes and groups: note text, group names, identifiers, creation and update timestamps and deletion markers used to synchronize deletions across devices.',
            'Session: session identifier, user identifier, creation, last activity and expiry timestamps, stored on the server and linked to a session cookie.',
            'Security and abuse prevention: login attempt counters and temporary lockouts (kept in memory), request rate limits and infrastructure access logs, which may include IP address, date/time and user agent.',
            'Privacy channel: email address and content of messages you send us.',
            'Local browser data: local SQLite database (OPFS) containing your notes and theme and language preferences in localStorage.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'We do not request sensitive personal data. You are responsible for your notes: avoid entering sensitive data or third-party data without a legal basis, and do not send secrets or sensitive data through the privacy channel.',
        },
      ],
    },
    {
      heading: '4. Purposes and legal bases',
      blocks: [
        {
          kind: 'paragraph',
          text: 'We process personal data for the following purposes under the legal bases in art. 7 of the LGPD:',
        },
        {
          kind: 'list',
          items: [
            'Create and maintain your account, save notes and groups and synchronize your data across devices: performance of a contract (art. 7, V).',
            'Authenticate you, maintain your session, enforce usage limits, lock out repeated access attempts and protect the service against abuse and fraud: legitimate interests of the controller in service security (art. 7, IX) and, where applicable, compliance with a legal obligation.',
            'Respond to data subject requests and comply with LGPD obligations: compliance with a legal obligation (art. 7, II).',
            'Store local theme and language preferences and use the essential session cookie: performance of a contract and legitimate interests in operating and securing the service; there are no advertising cookies.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'We do not run advertising, profiling, behavior analysis or automated decisions with your data. If that changes, this notice will be updated and we will request consent where required.',
        },
      ],
    },
    {
      heading: '5. Cookies and local storage',
      blocks: [
        {
          kind: 'paragraph',
          text: 'We use one essential session cookie (named sid, or __Host- in production) with HttpOnly, SameSite=Lax and Secure in production. It keeps you signed in for up to 14 days absolute lifetime and 3 days of inactivity. We do not use third-party cookies or trackers.',
        },
        {
          kind: 'paragraph',
          text: 'On your device, we store your selected theme and language in localStorage and a local database for notes. Local notes and demo mode data are not sent to the server, except notes synchronized while you are signed in to a real account.',
        },
      ],
    },
    {
      heading: '6. Sharing and international transfer',
      blocks: [
        {
          kind: 'paragraph',
          text: 'We do not sell or rent personal data. We do not share your data with advertisers or analytics tools.',
        },
        {
          kind: 'paragraph',
          text: 'Our production infrastructure (server, PostgreSQL and Redis) is hosted in Brazil and maintained by the controller and authorized operators.',
        },
        {
          kind: 'paragraph',
          text: 'The privacy contact address is a Gmail mailbox (Google LLC), which may process messages on servers outside Brazil. Messages sent to this channel may be transferred internationally under art. 33 of the LGPD and the provider contractual safeguards. Do not send secrets or sensitive data by email.',
        },
        {
          kind: 'paragraph',
          text: 'We may disclose data when necessary to comply with law, a court order or to protect rights.',
        },
      ],
    },
    {
      heading: '7. Retention and deletion',
      blocks: [
        {
          kind: 'list',
          items: [
            'Account, notes, groups and sync data: kept while your account exists. When you delete the account from the app account menu, server data is deleted immediately (permanent deletion) and all sessions are ended, subject to legal obligations or the regular exercise of rights.',
            'Sync deletion markers: kept while the account exists to propagate deletions across devices and deleted with the account.',
            'Sessions: up to 3 days of inactivity or 14 days total.',
            'Security counters and usage limits: kept in memory and discarded when the service restarts or the window expires.',
            'Messages sent to the privacy channel: kept in the provider mailbox for as long as needed to respond to you; no automatic deletion period is currently set, and messages are deleted manually when no longer needed, subject to legal obligations.',
            'Infrastructure access logs: kept on the production server under the operator server configuration for security and incident investigation; no fixed deletion period is currently set by this service, subject to legal obligations.',
            'Backups, if any exist, are kept under the operator backup configuration; this service does not currently set a fixed backup retention period.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Deleting your account removes server data and wipes the local copy saved in your browser on this device (local SQLite database). If the local copy cannot be removed, the account is not deleted. You can also remove local data at any time by clearing flashnotes.app site data in your browser settings.',
        },
      ],
    },
    {
      heading: '8. Your rights',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Under arts. 18 and 19 of the LGPD, you may request:',
        },
        {
          kind: 'list',
          items: [
            'confirmation that processing exists and access to your data;',
            'correction of incomplete, inaccurate or outdated data, including correcting the account email through the privacy channel;',
            'anonymization, blocking or erasure of unnecessary, excessive or unlawfully processed data;',
            'portability to another provider upon an express request;',
            'information about entities with which we share data and about international transfer;',
            'revocation of consent where processing relies on it — the core service currently relies on contract performance;',
            'information about automated decisions — there are no automated decisions.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'To exercise your rights, send a message to the privacy channel. We will verify your identity through the registered email and respond within the legal deadlines; confirmation and access are answered within 15 days (art. 19). You can also delete your account directly under Account → delete account.',
        },
        {
          kind: 'paragraph',
          text: 'If you are not satisfied, you may complain to ANPD (https://www.gov.br/anpd).',
        },
      ],
    },
    {
      heading: '9. Security',
      blocks: [
        {
          kind: 'paragraph',
          text: 'We adopt technical and administrative measures to protect data, including: scrypt password hashing; session cookies with HttpOnly, SameSite=Lax and Secure in production; HTTPS in production; session expiry; session revocation when an account is deleted; CSRF protection; request rate limits and progressive login lockout; per-user data isolation; and infrastructure access controls.',
        },
        {
          kind: 'paragraph',
          text: 'No system is completely secure. In the event of a relevant security incident, we will follow the LGPD (art. 48) and ANPD regulations, notifying authorities and data subjects where applicable.',
        },
      ],
    },
    {
      heading: '10. Children and adolescents',
      blocks: [
        {
          kind: 'paragraph',
          text: "The service is not directed to children under 12. Processing children's data requires specific and highlighted consent from at least one parent or legal guardian (art. 14 of the LGPD). Adolescents should use the service with guidance from their guardians. If we learn of data from a child under 12 without valid consent, it will be deleted; contact us to request it.",
        },
      ],
    },
    {
      heading: '11. Changes to this notice',
      blocks: [
        {
          kind: 'paragraph',
          text: 'We may update this notice. The last updated date will change and, for material changes, we will post a notice on the site or app. The current version is always available at flashnotes.app/privacy. Continuing to use the service after an update means you acknowledge the current version, without prejudice to your rights.',
        },
      ],
    },
    {
      heading: '12. Contact',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Controller: flashnotes. Data protection officer and privacy channel:',
        },
        {
          kind: 'email',
          label: PRIVACY_CONTACT_EMAIL,
          email: PRIVACY_CONTACT_EMAIL,
        },
        {
          kind: 'paragraph',
          text: 'Use this channel for personal data questions, exercising your rights or reporting security and privacy issues.',
        },
      ],
    },
  ],
};
