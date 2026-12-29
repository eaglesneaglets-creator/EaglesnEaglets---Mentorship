const SETTINGS_SECTIONS = [
  {
    id: 'account',
    path: 'account',
    label: 'Account',
    icon: 'person',
    roles: ['eagle', 'eaglet', 'admin'],
  },
  {
    // KYC profile view/edit — mentors + mentees only (admins have no KYC).
    id: 'profile',
    path: 'profile',
    label: 'Profile',
    icon: 'badge',
    roles: ['eagle', 'eaglet'],
  },
  {
    id: 'notifications',
    path: 'notifications',
    label: 'Notifications',
    icon: 'notifications',
    roles: ['eagle', 'eaglet', 'admin'],
  },
  {
    id: 'privacy',
    path: 'privacy',
    label: 'Privacy',
    icon: 'lock',
    roles: ['eagle', 'eaglet', 'admin'],
  },
  {
    id: 'admin-points',
    path: 'admin/points',
    label: 'Points Config',
    icon: 'workspace_premium',
    roles: ['admin'],
  },
];

export const sectionsForRole = (role) =>
  SETTINGS_SECTIONS.filter((section) => section.roles.includes(role));
