export const en = {
  nav: {
    main: 'Main',
    account: 'Account',
    note: 'note',
    groups: 'groups',
    signIn: 'sign in',
    signOut: 'sign out',
    language: 'Language',
    savedOnDevice: 'saved on this device',
  },
  action: {
    signIn: 'sign in',
    createAccount: 'create an account',
    writeNote: 'write a note',
    openApp: 'open the app',
  },
  sync: {
    failed:
      "Couldn't sync notes. They are saved on this device and will retry on the next change.",
    migrationFailed:
      "Couldn't load your notes from the previous version. They are still saved on this device and we'll try again the next time you sign in.",
  },
  auth: {
    email: 'Email',
    password: 'Password',
    somethingWentWrong: 'Something went wrong',
  },
  login: {
    title: 'Sign in to flashnotes',
    subtitle: 'Sign in to sync your notes across devices.',
    submit: 'Sign in',
    footerPrefix: 'New here?',
  },
  signup: {
    title: 'Create your flashnotes',
    subtitle: 'Create an account to sync your notes across devices.',
    submit: 'Create account',
    passwordHint: 'At least {{min}} characters.',
    passwordTooShort: 'Use at least {{min}} characters',
    footerPrefix: 'Already have an account?',
    notice:
      'By creating an account, you agree to the <terms>Terms of Use</terms> and acknowledge that you have read the <privacy>Privacy Notice</privacy>.',
  },
  legal: {
    label: 'Legal',
    terms: 'Terms of Use',
    privacy: 'Privacy Notice',
    lastUpdated: 'Last updated: {{date}}',
    backHome: 'Back to flashnotes',
  },
  landing: {
    tryFlashnotes: 'Try flashnotes',
    eyebrow: 'notes · groups · zero friction',
    heroTitle: 'Capture thoughts in seconds.',
    heroSubtitle: 'Retrieve them by group later.',
    heroBodyStart:
      'flashnotes is a tiny inbox for your brain. Type a thought, end it with a',
    groupMarker: '@group',
    heroBodyEnd:
      ', hit Shift+Enter. Find it later without sorting a single folder.',
    saveNote: 'Saved on this device.',
    browseGroups: 'browse your groups',
    noFolders: 'No folders. No titles. No save button.',
    featureOneTitle: 'Type. Shift+Enter. Done.',
    featureOneBody:
      'The composer is the whole app. One field, one shortcut, and the thought is out of your head.',
    featureTwoTitle: 'Groups, not folders',
    featureTwoBody:
      'End a note with @home or @work. One thought can land in more than one group at once.',
    featureThreeTitle: 'Plain text that lasts',
    featureThreeBody:
      'Bodies are stored without the markers. Export a group when you are ready to turn notes into writing.',
    footerCapture: 'flashnotes — capture now, sort later.',
    footerBuilt: 'built for people who think in fragments.',
  },
  composer: {
    newNote: 'New note',
    placeholder: "Write what's on your mind... and finish with a @group",
    writeSomething: 'Write something before dumping',
    couldNotSend: 'Could not send the note',
    saved: 'note saved',
    hintTouch: 'End with at least one @group',
    hintDesktop: 'Shift+Enter sends · end with at least one @group',
    submit: 'Note',
  },
  group: {
    count_one: '{{count}} note',
    count_other: '{{count}} notes',
    cardLabel: '@{{name}} ({{notes}})',
    delete: 'Delete group @{{name}}',
  },
  note: {
    edit: 'Edit note',
    save: 'Save',
    cancel: 'Cancel',
    confirmDelete: 'Confirm delete',
    confirmQuestion: 'confirm?',
    delete: 'Delete note',
    updateFailed: 'Could not update the note',
    removeGroupFailed: 'Could not remove the group',
    deleteFailed: 'Could not delete the note',
  },
  account: {
    delete: 'delete account',
    confirmDelete: 'Confirm delete',
    cancel: 'Cancel',
    deleteFailed: 'Could not delete the account',
  },
  groupsPage: {
    title: 'groups',
    loading: 'loading groups…',
    empty: 'No groups yet.',
    emptyTail: 'to create the first one.',
    loadFailed: 'Could not load the groups',
    deleteFailed: 'Could not delete the group',
  },
  groupNotesPage: {
    loading: 'loading notes…',
    empty: 'No notes with @{{group}} yet.',
    emptyTail: 'to add the first one.',
    loadFailed: 'Could not load the notes',
  },
} as const;
