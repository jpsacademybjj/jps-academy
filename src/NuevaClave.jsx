import { useState } from 'react'
import { supabase } from './supabase'

function traducir(msg) {
  if (msg.includes('different')) return 'La contraseña nueva debe ser distinta de la anterior.'
  if (msg.includes('at least')) return 'La contraseña debe tener al menos 6 caracteres.'
  return msg
}

export default function NuevaClave({ onTerminar }) {
  const [clave1, setClave1] = useState('')
  const [clave2, setClave2] = useState('')
  const [mensaje, setMensaje] = useState(null)
  const [enviando, setEnviando] = useState(false)

  async function guardar(e) {
    e.preventDefault()
    if (clave1 !== clave2) {
      setMensaje({ tipo: 'error', texto: 'Las dos contraseñas no coinciden.' })
      return
    }
    setEnviando(true)
    setMensaje(null)
    const { error } = await supabase.auth.updateUser({ password: clave1 })
    if (error) {
      setMensaje({ tipo: 'error', texto: traducir(error.message) })
      setEnviando(false)
    } else {
      onTerminar()
    }
  }

  return (
    <main className="tarjeta">
      <h1>JPS Academy</h1>
      <p className="suave">Elige tu contraseña nueva</p>
      <form onSubmit={guardar}>
        <label htmlFor="c1">Contraseña nueva</label>
        <input id="c1" type="password" minLength={6} value={clave1} onChange={(e) => setClave1(e.target.value)} required />
        <label htmlFor="c2">Repite la contraseña</label>
        <input id="c2" type="password" minLength={6} value={clave2} onChange={(e) => setClave2(e.target.value)} required />
        {mensaje && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}
        <button disabled={enviando}>Guardar contraseña</button>
      </form>
    </main>
  )
}