import { cleanSettings, type Settings } from './model'
import { dosVersiones } from '../../../src/lib/puente'

export const AJUSTES_PROPIOS = ['pistol2711', 'lsit2711', 'metas2711', 'cuerda2711', 'talones2711', 'legs2711', 'orden2711', 'habilidades2711', 'pecho2711', 'ajuste2711', 'cierre2711', 'planche2711', 'dominadas2811', 'rondas2811', 'chin2811', 'finanzasAviso', 'finanzasClave', 'finanzasGoogle', 'finanzasPideGoogle', 'cortas', 'deporteFijo', 'garmin', 'garminModo', 'relojPend', 'relojNo'] as const satisfies readonly (keyof Settings)[]
export const { ajustesVistos, conPuente } = dosVersiones<Settings>({ mias: AJUSTES_PROPIOS, limpiar: cleanSettings, prefijo: 'kiki:' })
