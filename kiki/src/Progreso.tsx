import { useState } from 'react'
import type { AppData } from './lib/model'
import { conBascula } from './lib/bascula'
import { Peso } from './Peso'
import { PhotoLab } from './PhotoLab'

type Commit = (update: (d: AppData) => AppData) => void
type Msg = (text: string, undo?: () => void) => void

export function Progreso({ data, commit, onMessage }: { data: AppData; commit: Commit; onMessage: Msg }) {
  const [bascula, setBascula] = useState(conBascula)
  return <div className="d-coach">
    <PhotoLab data={data} commit={commit} onMessage={onMessage} bascula={bascula} />
    <Peso data={data} commit={commit} onMessage={onMessage} onCambio={setBascula} />
  </div>
}
