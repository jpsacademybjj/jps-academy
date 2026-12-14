import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Horario from './Horario'
import Perfil from './Perfil'
import Familia from './Familia'
import Avisos from './Avisos'
import Pagos from './Pagos'
import Profesorado from './Profesorado'
import Usuarios from './Usuarios'

export default function Home({ session }) {
  const [perfil, setPerfil] = useState(null)
  const [error, setError] = useState(null)
  const [vista, setVista] = useState('horario')

  useEffect(() => {
    supabase
      .from('profiles')
      .select('full_name, role, teacher_area')
      .eq('user_id', session.user.id)
      .single()
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setPerfil(data)
      })
  }, [session.user.id])

  const esStaff = perfil && perfil.role !== 'familia'
  const esAdmin = perfil && perfil.role === 'admin'

  const pestanas = [
    ['horario', 'Horario'],
    ['perfil', 'Mi perfil'],
    ['familia', 'Mi familia'],
    ['pagos', esAdmin ? 'Pagos' : 'Mis pagos'],
    ['avisos', 'Avisos'],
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
            onClick={() => setVista(clave)}
          >
            {texto}
          </button>
        ))}
      </div>

      {vista === 'horario' && <Horario />}
      {vista === 'perfil' && perfil && (
        <Perfil session={session} perfil={perfil} onNombre={(n) => setPerfil((p) => ({ ...p, full_name: n }))} />
      )}
      {vista === 'familia' && <Familia session={session} />}
      {vista === 'pagos' && <Pagos esAdmin={esAdmin} />}
      {vista === 'avisos' && <Avisos esStaff={esStaff} session={session} />}
      {vista === 'staff' && esStaff && <Profesorado session={session} perfil={perfil} />}
      {vista === 'usuarios' && esAdmin && <Usuarios session={session} />}

      <button className="enlace" onClick={() => supabase.auth.signOut()}>
        Cerrar sesión
      </button>
    </main>
  )
}