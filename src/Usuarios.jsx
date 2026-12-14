import { useEffect, useState } from 'react'
import { supabase } from './supabase'

function Fila({ u, esYo, onGuardado }) {
  const [rol, setRol] = useState(u.role)
  const [area, setArea] = useState(u.teacher_area || '')
  const [mensaje, setMensaje] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const cambiado = rol !== u.role || (rol === 'profesor' && area !== (u.teacher_area || ''))

  async function guardar() {
    if (rol === 'profesor' && !area) {
      setMensaje({ tipo: 'error', texto: 'Elige el área del profesor.' })
      return
    }
    setGuardando(true)
    setMensaje(null)
    const { error } = await supabase.rpc('asignar_rol', {
      p_user: u.user_id,
      p_role: rol,
      p_area: rol === 'profesor' ? area : null,
    })
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    else {
      setMensaje({ tipo: 'ok', texto: 'Guardado.' })
      onGuardado()
    }
    setGuardando(false)
  }

  return (
    <div className="clase">
      <strong>{u.full_name}</strong>
      {esYo && ' (tú)'}
      <div className="suave">
        {u.email}
        {u.phone ? ` · ${u.phone}` : ''}
      </div>
      {esYo ? (
        <p className="suave">Tu propio rol no se puede cambiar desde aquí.</p>
      ) : (
        <>
          <div className="fila">
            <div>
              <label htmlFor={`r-${u.user_id}`}>Rol</label>
              <select id={`r-${u.user_id}`} value={rol} onChange={(e) => setRol(e.target.value)}>
                <option value="familia">Familia</option>
                <option value="profesor">Profesor</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
            {rol === 'profesor' && (
              <div>
                <label htmlFor={`a-${u.user_id}`}>Área</label>
                <select id={`a-${u.user_id}`} value={area} onChange={(e) => setArea(e.target.value)}>
                  <option value="">Elige área</option>
                  <option value="ninos">Niños</option>
                  <option value="bjj">BJJ</option>
                  <option value="mma">MMA</option>
                </select>
              </div>
            )}
          </div>
          {mensaje && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}
          <button type="button" className="mini" disabled={!cambiado || guardando} onClick={guardar}>
            Guardar
          </button>
        </>
      )}
    </div>
  )
}

export default function Usuarios({ session }) {
  const [lista, setLista] = useState(null)
  const [error, setError] = useState(null)

  async function cargar() {
    const { data, error } = await supabase.rpc('listar_usuarios')
    if (error) setError(error.message)
    else setLista(data)
  }

  useEffect(() => {
    cargar()
  }, [])

  return (
    <section>
      <h2>Usuarios</h2>
      <p className="suave">Asigna aquí quién es profesor y de qué área. Las familias no necesitan ningún cambio.</p>
      {error && <p className="aviso error">{error}</p>}
      {lista === null && !error && <p className="suave">Cargando…</p>}
      {lista &&
        lista.map((u) => (
          <Fila key={u.user_id} u={u} esYo={u.user_id === session.user.id} onGuardado={cargar} />
        ))}
    </section>
  )
}