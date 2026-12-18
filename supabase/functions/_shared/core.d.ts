// Tipos mínimos del paquete generado desde src/lib/remindServer.ts.
type Row = { collection: string; id: string; payload: Record<string, unknown>; deleted: boolean; clientUpdatedAt: number }
type Note = { kind: string; key: string; title: string; body: string; url: string }
type Settings = { reminders: unknown; sleepTarget: number; [k: string]: unknown }
export declare const EMPTY_DATA: Record<string, unknown>
export declare function applyRecords(data: Record<string, unknown>, rows: Row[]): Record<string, unknown>
export declare function cleanSettings(value: unknown): Settings
export declare function dueKinds(reminders: unknown, sleepTarget: number, now: number): string[]
export declare function dueNotes(data: Record<string, unknown>, now: number, real?: number): Note[]
export declare const PASE_VENTANA_MS: number
type Reto = { id: string; participantes: string[]; [k: string]: unknown }
export declare const AVISO_RETO_VENTANA_MS: number
export declare function retoDesdeFila(fila: Record<string, unknown>): Reto
export declare function avisosReto(lista: Reto[], uid: string, nombre: (id: string) => string, ahora?: number): Note[]
export declare function testNote(): Note
type Liga = { semana?: string; detras?: string[] }
type FilaAvisos = { user_id: string; liga: Liga; [k: string]: unknown }
type PerfilLiga = { uid: string; xp: number; semanaDe: string }
export declare const VENTANA_KIKI_MS: number
export declare function filaAvisos(v: Record<string, unknown>): FilaAvisos
export declare function avisosKiki(f: FilaAvisos, a: { retos: Reto[]; solicitudes: { de: string; creado: number }[]; yo?: PerfilLiga; amigos: PerfilLiga[]; nombre: (id: string) => string }, now: number, real: number): { notas: Note[]; liga: Liga }
export declare function diffRecords(prev: Record<string, unknown>, next: Record<string, unknown>, now?: number): Row[]
export declare function parseNfc(search: string): { tag: string; habit?: string } | null
type Night = { capacity: number; given: number; reflection?: string }
export declare function nfcServerAction(data: Record<string, unknown>, action: { tag: string; habit?: string; night?: Night }, now: number, day: string): { next: Record<string, unknown>; title: string; text: string; open?: boolean }
