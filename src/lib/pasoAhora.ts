/** Qué paso de Hoy dice "Te toca". Después de la 1 pm las preguntas de la mañana ya no van primero
 *  (la hoja de la mañana tampoco se ofrece sola a esa hora), salvo que sean lo único pendiente. */
export function nowIndex(nodes: { kind: string; state: string }[], hour: number): number {
  const todo = (n: { state: string }) => n.state === 'todo'
  if (hour >= 13) { const i = nodes.findIndex(n => todo(n) && n.kind !== 'manana'); if (i >= 0) return i }
  return nodes.findIndex(todo)
}
