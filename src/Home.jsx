import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import Horario from './Horario'
import Perfil from './Perfil'
import Familia from './Familia'
import Avisos from './Avisos'
import Pagos from './Pagos'
import Profesorado from './Profesorado'
import Usuarios from './Usuarios'
import Tienda from './Tienda'
import Icono from './Icono'

export default function Home({ session }) {
  const [perfil, setPerfil] = useState(null)
  const [error, setError] = useState(null)
  const [vista, setVista] = useState('horario')
  const [sinLeer, setSinLeer] = useState(0)
  const [nuevosDesde, setNuevosDesde] = useState(null)
  const vistoRef = useRef(null)
  const vistaRef = useRef('horario')

  const contar = useCallback(async () => {
    if (!vistoRef.current || vistaRef.current === 'avisos') return
    const { count } = await supabase
      .from('announcements')
      .select('id', { count: 'exact', head: true })
      .gt('created_at', vistoRef.current)
      .or(`created_by.is.null,created_by.neq.${session.user.id}`)
    setSinLeer(count || 0)
  }, [session.user.id])

  useEffect(() => {
    supabase
      .from('profiles')
      .select('full_name, role, teacher_area, announcements_seen_at')
      .eq('user_id', session.user.id)
      .single()
      .then(({ data, error }) => {
        if (error) {
          setError(error.message)
        } else {
          setPerfil(data)
          vistoRef.current = data.announcements_seen_at
          setNuevosDesde(data.announcements_seen_at)
          contar()
        }
      })
  }, [session.user.id, contar])

  useEffect(() => {
    const t = setInterval(contar, 60000)
    const alVolver = () => {
      if (document.visibilityState === 'visible') contar()
    }
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [contar])

  async function abrir(clave) {
    setVista(clave)
    vistaRef.current = clave
    if (clave === 'avisos') {
      setSinLeer(0)
      const { data } = await supabase.rpc('marcar_avisos_vistos')
      if (data) vistoRef.current = data
    }
  }

  const esStaff = perfil && perfil.role !== 'familia'
  const esAdmin = perfil && perfil.role === 'admin'

  const pestanas = [
    ['horario', 'Horario'],
    ['perfil', 'Mi perfil'],
    ['familia', 'Mi familia'],
    ['pagos', esAdmin ? 'Pagos' : 'Mis pagos'],
    ['avisos', 'Avisos'],
        ['tienda', 'Equipación'],
  ]
  if (esStaff) pestanas.push(['staff', 'Profesorado'])
  if (esAdmin) pestanas.push(['usuarios', 'Usuarios'])

  return (
    <main className="tarjeta">
      <h1>JPS Academy</h1>
      {error && <p className="aviso error">No se pudo leer tu perfil: {error}</p>}
      {perfil && <p className="suave">Hola, {perfil.full_name}</p>}

      <div className="dias pestanas">
        {pestanas.map(([clave, texto]) => (
          <button
            key={clave}
            type="button"
            className={vista === clave ? 'dia activo' : 'dia'}
            onClick={() => abrir(clave)}
          >
            <Icono clave={clave} />
            <span>{texto}</span>
            {clave === 'avisos' && sinLeer > 0 && (
              <span className="punto" aria-label={`${sinLeer} avisos sin leer`}>
                {sinLeer}
              </span>
            )}
          </button>
        ))}
      </div>

      {vista === 'horario' && <Horario session={session} perfil={perfil} />}      {vista === 'perfil' && perfil && (
        <Perfil session={session} perfil={perfil} onNombre={(n) => setPerfil((p) => ({ ...p, full_name: n }))} />
      )}
      {vista === 'familia' && <Familia session={session} />}
      {vista === 'pagos' && <Pagos esAdmin={esAdmin} />}
      {vista === 'avisos' && <Avisos esStaff={esStaff} session={session} nuevosDesde={nuevosDesde} />}
            {vista === 'tienda' && <Tienda esAdmin={esAdmin} />}
      {vista === 'staff' && esStaff && <Profesorado session={session} perfil={perfil} />}
      {vista === 'usuarios' && esAdmin && <Usuarios session={session} />}

      <button className="enlace" onClick={() => supabase.auth.signOut()}>
        Cerrar sesión
      </button>
    </main>
  )
}