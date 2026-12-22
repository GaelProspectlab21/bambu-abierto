let pendiente: string | null = null
export function abrirAjuste(id: string): void { pendiente = id }
export function verAjuste(): string | null { return pendiente }
export function soltarAjuste(): void { pendiente = null }
