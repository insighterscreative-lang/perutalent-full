/** Minúsculas y sin tildes, para buscar "diseno" y encontrar "Diseño". */
export function sinTildes(t: string): string {
  return (t || '').toLowerCase().normalize('NFD').replace(/\p{M}+/gu, '');
}

export function coincide(nombre: string, busqueda: string): boolean {
  return sinTildes(nombre).includes(sinTildes(busqueda.trim()));
}
