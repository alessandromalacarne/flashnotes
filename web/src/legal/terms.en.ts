import { PRIVACY_CONTACT_EMAIL, type LegalDocument } from './types.ts';

export const termsEn: LegalDocument = {
  title: 'Terms of Use',
  updatedAt: '14 December 2026',
  intro:
    'These Terms of Use govern the hosted service at flashnotes.app, operated by the flashnotes project. By creating an account or using the service, you agree to these terms and to the Privacy Notice.',
  sections: [
    {
      heading: '1. Service',
      blocks: [
        {
          kind: 'paragraph',
          text: 'flashnotes lets you capture short notes ending with one or more @group markers, organize notes by group and synchronize your data across devices when you use a real account. The hosted service is operated from Brazil.',
        },
        {
          kind: 'paragraph',
          text: 'The project source code is available under the license declared in the repository. These terms apply only to the hosted service at flashnotes.app, not to self-hosted instances operated by third parties.',
        },
      ],
    },
    {
      heading: '2. Eligibility and account',
      blocks: [
        {
          kind: 'paragraph',
          text: 'You must have legal capacity to enter into these terms or use the service with consent and supervision of a parent or legal guardian. The service is not intended for children under 12.',
        },
        {
          kind: 'list',
          items: [
            'Provide a valid email address and keep your account information up to date.',
            'Keep your password confidential and do not share your account. Tell us immediately through the privacy channel if you suspect unauthorized use.',
            'You are responsible for activity under your account while it is active, except for unauthorized use not attributable to your conduct.',
          ],
        },
      ],
    },
    {
      heading: '3. User content',
      blocks: [
        {
          kind: 'list',
          items: [
            'Notes and other content you create are yours. You retain ownership of them.',
            'You grant us a limited, non-exclusive, royalty-free license to host, store, synchronize, transmit and display your content solely to operate the service.',
            'You represent that you have the right to use the content you submit and you are responsible for it, including any third-party personal data you may include in notes. Do not submit unlawful, offensive or malicious content or content that infringes third-party rights.',
            'Content is subject to the Privacy Notice. The local copy in your browser remains on this device while you use the workspace; deleting your account removes the account copy from this device.',
          ],
        },
      ],
    },
    {
      heading: '4. Acceptable use',
      blocks: [
        {
          kind: 'paragraph',
          text: 'You agree not to:',
        },
        {
          kind: 'list',
          items: [
            'use the service for unlawful, abusive or fraudulent activities or to infringe third-party rights;',
            'attempt to access accounts, data or systems without authorization, or bypass request limits, authentication or abuse protections;',
            'overload, disrupt or compromise the security or availability of the service;',
            'distribute malware or malicious content;',
            'resell, scrape or commercially exploit the service without authorization, subject to the rights granted by the open-source license and applicable law.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'We may investigate violations and suspend or terminate accounts that compromise the service or violate these terms or the law.',
        },
      ],
    },
    {
      heading: '5. Availability, warranties and liability',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The service is provided as is and as available, without warranty of uninterrupted, error-free operation or permanent data preservation. We recommend keeping your own copies of important notes.',
        },
        {
          kind: 'paragraph',
          text: 'We may change, suspend or discontinue features of the service. To the extent permitted by applicable law, we are not liable for indirect damages, lost profits or data loss arising from use of the service. Nothing in these terms excludes mandatory consumer rights or liability for willful misconduct or gross negligence.',
        },
      ],
    },
    {
      heading: '6. Suspension and termination',
      blocks: [
        {
          kind: 'paragraph',
          text: 'You may terminate your account at any time under Account → delete account or through the privacy channel. We may suspend or terminate access for violation of these terms, security risk, legal requirement or to protect the service and other users, with notice where possible.',
        },
        {
          kind: 'paragraph',
          text: 'After termination, data will be handled as described in the Privacy Notice. Provisions on liability, intellectual property and governing law survive termination.',
        },
      ],
    },
    {
      heading: '7. Privacy',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The processing of personal data is described in the Privacy Notice, available at flashnotes.app/privacy. The controller is the flashnotes project and the data protection officer can be reached through the privacy channel:',
        },
        {
          kind: 'email',
          label: PRIVACY_CONTACT_EMAIL,
          email: PRIVACY_CONTACT_EMAIL,
        },
        {
          kind: 'paragraph',
          text: 'You may exercise your rights under the LGPD through this channel, as described in the Privacy Notice.',
        },
      ],
    },
    {
      heading: '8. Changes to these terms',
      blocks: [
        {
          kind: 'paragraph',
          text: 'We may update these terms. The last updated date will change and, for material changes, we will post a notice on the site or app. If you continue using the service after the new version takes effect, we will consider that you accepted it. If you disagree, stop using the service and delete your account.',
        },
      ],
    },
    {
      heading: '9. Intellectual property',
      blocks: [
        {
          kind: 'paragraph',
          text: 'The flashnotes name, brand, design and site and app content belong to the flashnotes project, except for notes and content you create. The source code follows the license declared in the project repository.',
        },
      ],
    },
    {
      heading: '10. Governing law and contact',
      blocks: [
        {
          kind: 'paragraph',
          text: 'These terms are governed by the laws of the Federative Republic of Brazil. Mandatory consumer rules and rights remain applicable. For questions about these terms, use the contact channel:',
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
