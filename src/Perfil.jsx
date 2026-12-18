import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { reqPara, HITO_MMA } from './reglas'
import Cinturon from './Cinturon'
import FotoAlumno from './FotoAlumno'
import PermisoFoto from './PermisoFoto'
import Ranking from './Ranking'

const ORD = ['', '1.er', '2.º', '3.er', '4.º', '5.º', '6.º']

function fechaMes(iso) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
}

function textoPromo(p) {
  return p.to_stripes > 0 ? `${ORD[p.to_stripes]} grado de cinturón ${p.to_belt}` : `Cinturón ${p.to_belt}`
}

function mensajeMotivacion(desde, mes, req) {
  const falta = req - desde
  if (falta <= 0) return '¡Has cumplido las clases para tu próximo grado! Habla con tu profesor.'
  if (falta <= 5) return `¡Ya casi! Solo te faltan ${falta} clases.`
  if (mes > 0) return `Llevas ${mes} ${mes === 1 ? 'clase' : 'clases'} este mes. ¡Sigue así!`
  return 'Cada clase te acerca al siguiente grado. ¡Te esperamos en el tatami!'
}

function mensajeMma(total, mes, falta) {
  if (total === 0) return 'Tu primera clase de MMA te está esperando. ¡Anímate!'
  if (falta <= 5) return `¡Ya casi! Te faltan ${falta} clases para tu próximo hito.`
  if (mes > 0) return `Llevas ${mes} ${mes === 1 ? 'clase' : 'clases'} de MMA este mes. ¡Buen ritmo!`
  return 'Cada clase de MMA suma. ¡Te esperamos!'
}

function MisDatos({ session, perfil, onNombre }) {
  const [nombre, setNombre] = useState(perfil.full_name || '')
  const [telefono, setTelefono] = useState('')
  const [mensaje, setMensaje] = useState(null)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    supabase
      .from('profiles')
      .select('phone')
      .eq('user_id', session.user.id)
      .single()
      .then(({ data }) => setTelefono(data?.phone || ''))
  }, [session.user.id])

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    setMensaje(null)
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: nombre, phone: telefono || null })
      .eq('user_id', session.user.id)
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    else {
      setMensaje({ tipo: 'ok', texto: 'Datos guardados.' })
      onNombre(nombre)
    }
    setGuardando(false)
  }

  return (
    <form onSubmit={guardar}>
      <h2>Mis datos</h2>
      <p className="suave">{session.user.email}</p>
      <label htmlFor="d-nombre">Nombre y apellidos</label>
      <input id="d-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
      <label htmlFor="d-tel">Teléfono</label>
      <input id="d-tel" type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
      {mensaje && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}
      <button disabled={guardando}>Guardar datos</button>
    </form>
  )
}

function BloqueCinturon({ a }) {
  const req = reqPara(a.belt_system)
  const pct = Math.min(100, Math.round((a.desde / req) * 100))
  return (
    <>
      <div className="suave">
        Cinturón {a.belt} · {a.stripes} {a.stripes === 1 ? 'grado' : 'grados'}
      </div>
      <Cinturon belt={a.belt} stripes={a.stripes} />
      <div className="fila-clase suave">
        <span>
          {a.desde} de {req} clases para el siguiente grado
        </span>
        <span>{pct}%</span>
      </div>
      <div className="barra">
        <div style={{ width: `${pct}%` }} />
      </div>
      <p>{mensajeMotivacion(a.desde, a.mesBjj, req)}</p>
      <p className="suave">Cada día de entrenamiento cuenta una vez, aunque hagas dos clases.</p>
      <div className="stats">
        <div>
          <strong>{a.mesBjj}</strong>
          <span className="suave">clases este mes</span>
        </div>
        <div>
          <strong>{a.totalBjj}</strong>
          <span className="suave">clases en total</span>
        </div>
        <div>
          <strong>{a.historial.length}</strong>
          <span className="suave">promociones</span>
        </div>
      </div>
      {a.historial.length > 0 && (
        <>
          <strong>Historial</strong>
          {a.historial.map((h, i) => (
            <div className="suave" key={i}>
              {textoPromo(h)} · {fechaMes(h.promoted_at)}
            </div>
          ))}
        </>
      )}
    </>
  )
}

function BloqueMma({ a }) {
  const resto = a.totalMma % HITO_MMA
  const hitos = Math.floor(a.totalMma / HITO_MMA)
  const pct = Math.round((resto / HITO_MMA) * 100)
  return (
    <>
      <p style={{ margin: '14px 0 0' }}>
        <strong>MMA</strong>
      </p>
      <div className="fila-clase suave">
        <span>
          {resto} de {HITO_MMA} clases para el próximo hito
        </span>
        <span>{pct}%</span>
      </div>
      <div className="barra">
        <div style={{ width: `${pct}%` }} />
      </div>
      <p>{mensajeMma(a.totalMma, a.mesMma, HITO_MMA - resto)}</p>
      <div className="stats">
        <div>
          <strong>{a.mesMma}</strong>
          <span className="suave">clases este mes</span>
        </div>
        <div>
          <strong>{a.totalMma}</strong>
          <span className="suave">clases en total</span>
        </div>
        <div>
          <strong>{hitos}</strong>
          <span className="suave">hitos</span>
        </div>
      </div>
    </>
  )
}

function PermisoRanking({ alumno, onCambio }) {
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
        <input type="checkbox" checked={alumno.image_consent} onChange={(e) => cambiar(e.target.checked)} />
        Aparecer en el ranking de la academia
      </label>
      <p className="suave">
        Si lo activas, las familias de su misma disciplina verán su nombre, la inicial del apellido, su foto, su
        cinturón y sus clases. Puedes quitarlo cuando quieras.
      </p>
      {error && <p className="aviso error">{error}</p>}
    </div>
  )
}

export default function Perfil({ session, perfil, onNombre }) {
  const [alumnos, setAlumnos] = useState(null)
  const [selId, setSelId] = useState(null)
  const [vista, setVista] = useState('actividad')

  useEffect(() => {
    async function cargar() {
      const { data: al } = await supabase
        .from('students')
        .select('id, full_name, belt, stripes, started_at, belt_system, photo_at, image_consent, enrollments(area)')
        .eq('family_id', session.user.id)
        .eq('active', true)
        .order('created_at')
      const ids = (al || []).map((a) => a.id)
      if (ids.length === 0) {
        setAlumnos([])
        return
      }
      const hoy = new Date()
      const inicioMes = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-01`
      const [{ data: pr }, { data: asis }, { data: promo }] = await Promise.all([
        supabase.from('student_progress').select('student_id, classes_since_last').in('student_id', ids),
        supabase.from('attendance').select('student_id, class_date, classes(category)').in('student_id', ids),
        supabase
          .from('promotions')
          .select('student_id, to_belt, to_stripes, promoted_at')
          .in('student_id', ids)
          .order('promoted_at', { ascending: false }),
      ])
      const lista = al.map((a) => {
        const p = (pr || []).find((x) => x.student_id === a.id)
        const filas = (asis || []).filter((x) => x.student_id === a.id)
        const dias = (esMma) =>
          new Set(filas.filter((x) => (x.classes?.category === 'mma') === esMma).map((x) => x.class_date))
        const bjj = dias(false)
        const mma = dias(true)
        const delMes = (conjunto) => [...conjunto].filter((d) => d >= inicioMes).length
        return {
          ...a,
          areas: a.enrollments.map((e) => e.area),
          desde: Number(p?.classes_since_last ?? 0),
          totalBjj: bjj.size,
          mesBjj: delMes(bjj),
          totalMma: mma.size,
          mesMma: delMes(mma),
          historial: (promo || []).filter((x) => x.student_id === a.id),
        }
      })
      setAlumnos(lista)
      setSelId(lista[0].id)
    }
    cargar()
  }, [session.user.id])

  function cambiarRanking(id, valor) {
    setAlumnos((lista) => lista.map((a) => (a.id === id ? { ...a, image_consent: valor } : a)))
  }

  const sel = alumnos ? alumnos.find((a) => a.id === selId) : null

  return (
    <section>
      <MisDatos session={session} perfil={perfil} onNombre={onNombre} />

      <h2>Mi progreso</h2>
      {alumnos === null && <p className="suave">Cargando…</p>}
      {alumnos && alumnos.length === 0 && (
        <p className="suave">Añade un alumno en «Mi familia» para ver aquí su cinturón y su progreso.</p>
      )}

      {sel && (
        <>
          {alumnos.length > 1 && (
            <div className="selector">
              {alumnos.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className={a.id === sel.id ? 'avatar-btn activo' : 'avatar-btn'}
                  aria-label={a.full_name}
                  onClick={() => setSelId(a.id)}
                >
                  <FotoAlumno alumno={a} />
                </button>
              ))}
            </div>
          )}

          <h3>{sel.full_name}</h3>
          <div className="dias">
            <button type="button" className={vista === 'actividad' ? 'dia activo' : 'dia'} onClick={() => setVista('actividad')}>
              Actividad
            </button>
            <button type="button" className={vista === 'ranking' ? 'dia activo' : 'dia'} onClick={() => setVista('ranking')}>
              Ranking
            </button>
          </div>

          {vista === 'actividad' ? (
            <div className="clase" key={sel.id}>
              <FotoAlumno alumno={sel} grande editable />
              {(sel.areas.includes('bjj') || sel.areas.includes('ninos')) && <BloqueCinturon a={sel} />}
              {sel.areas.includes('mma') && <BloqueMma a={sel} />}
              <p className="suave">Entrenando desde {fechaMes(sel.started_at)}</p>
              <PermisoFoto alumno={sel} onCambio={cambiarRanking} />
            </div>
          ) : (
            <Ranking key={sel.id} alumno={sel} propios={alumnos.map((a) => a.id)} />
          )}
        </>
      )}
    </section>
  )
}