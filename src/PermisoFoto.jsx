import { useState } from 'react'
import { supabase } from './supabase'

export default function PermisoFoto({ alumno, onCambio }) {
  const [error, setError] = useState(null)

  async function cambiar(valor) {
    setError(null)
    const { error } = await supabase.from('students').update({ image_consent: valor }).eq('id', alumno.id)
    if (error) setError(error.message)
    else onCambio(alumno.id, valor)
  }

  return (
    <div>
      <label className="casilla">
        <input type="checkbox" checked={!!alumno.image_consent} onChange={(e) => cambiar(e.target.checked)} />
        Autorizo el uso de la foto del alumno en la app
      </label>
      <p className="suave">
        Con esta autorización, su foto se ve en el ranking y en las listas de quién va a las clases, solo para las
        familias de su misma disciplina. Sin ella, aparece con sus iniciales. Se puede cambiar cuando quieras.
      </p>
      {error && <p className="aviso error">{error}</p>}
    </div>
  )
}