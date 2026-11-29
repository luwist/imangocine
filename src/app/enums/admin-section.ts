export const ADMIN_SECTIONS = [
  { value: 'movies', label: 'Películas' },
  { value: 'showtimes', label: 'Funciones y salas' },
  { value: 'products', label: 'Productos' },
  { value: 'combos', label: 'Combos' },
  { value: 'coupons', label: 'Promociones' },
  { value: 'reports', label: 'Reportes' },
  { value: 'users', label: 'Usuarios y empleados' },
  { value: 'roles', label: 'Roles y permisos' },
  { value: 'proposals', label: 'Propuestas de películas' },
  { value: 'waitlists', label: 'Listas de espera' },
  { value: 'activity_log', label: 'Actividad' },
  { value: 'validation', label: 'Validación de entradas' },
] as const;

export type AdminSection = (typeof ADMIN_SECTIONS)[number]['value'];
