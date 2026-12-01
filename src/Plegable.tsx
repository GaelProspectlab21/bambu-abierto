import type { ReactNode } from 'react'

/**
 * v14 · Lo secundario se pliega (debugeo visual, 30-nov). Una pantalla muestra lo que haces hoy; lo demás vive
 * aquí con un resumen de una línea, sin perder ninguna función. Usa <details>: funciona sin JavaScript extra,
 * con teclado y con lector de pantalla.
 */
export function Plegable({ titulo, resumen, children, abierto = false, className = '' }: { titulo: string; resumen?: string; children: ReactNode; abierto?: boolean; className?: string }) {
  return <details className={`d-card plegable ${className}`} open={abierto || undefined}>
    <summary><span className="plegable-titulo">{titulo}</span>{resumen && <small>{resumen}</small>}</summary>
    <div className="plegable-cuerpo">{children}</div>
  </details>
}
