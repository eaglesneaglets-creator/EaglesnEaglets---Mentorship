/** Addresses of the course pages, which differ per role. */
const HOME = { eagle: '/eagle/content', admin: '/admin/content', eaglet: '/eaglet/assignments' };

export const coursesPath = (role) => HOME[role] || HOME.eaglet;
export const coursePath = (role, id) => `${coursesPath(role)}/${id}`;
export const editCoursePath = (role, id) => `${coursesPath(role)}/${id}/edit`;
export const newCoursePath = (role) => `${coursesPath(role)}/upload`;
export const quizPath = (id) => `/eaglet/modules/${id}/quiz`;

/** The address to give to mentees, whoever copies it. */
export const menteeLink = (id) => `${window.location.origin}${HOME.eaglet}/${id}`;
