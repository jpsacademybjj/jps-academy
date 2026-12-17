import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { reqPara, HITO_MMA } from './reglas'
import Cinturon from './Cinturon'
import FotoAlumno from './FotoAlumno'

const SISTEMAS = {
  adulto: ['blanco', 'azul', 'morado', 'marrón', 'negro'],
  infantil: [
    'blanco',
    'gris y blanco',
    'gris',
    'gris y negro',
    'amarillo y blanco',
    'amarillo',
    'amarillo y negro',
    'naranja y blanco',
    'naranja',
    'naranja y negro',
    'verde y blanco',
    'verde',
    'verde y negro',
  ],
}
const AREAS = { bjj: 'BJJ', mma: 'MMA', ninos: 'Niños' }

function hoyISO() {
  const d = new Date()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mes}-${dia}`
}

function siguiente(a) {
  const orden = SISTEMAS[a.belt_system]
  const max = a.belt === 'negro' ? 6 : 4
  if (a.stripes < max) return { belt: a.belt, stripes: a.stripes + 1, texto: 'Dar grado' }
  const i = orden.indexOf(a.belt)
  if (i >= 0 && i < orden.length - 1) {
    return { belt: orden[i + 1], stripes: 0, texto: `Subir a cinturón ${orden[i + 1]}` }
  }
  return null
}

function textoUltima(d) {
  if (d === null || d === undefined) return 'Todavía no ha venido a ninguna clase'
  if (d === 0) return 'Vino hoy'
  if (d === 1) return 'Vino ayer'
  return `Última clase hace ${d} días`
}

function PasarLista({ session, area }) {
  const [fecha, setFecha] = useState(hoyISO())
  const [clases, setClases] = useState([])
  const [claseId, setClaseId] = useState('')
  const [inscritos, setInscritos] = useState([])
  const [presentes, setPresentes] = useState([])
  const [mensaje, setMensaje] = useState(null)

  useEffect(() => {
    const d = new Date(fecha + 'T00:00:00')
    const weekday = ((d.getDay() + 6) % 7) + 1
    supabase
      .from('classes')
      .select('id, name, starts, ends')
      .eq('weekday', weekday)
      .eq('active', true)
      .eq('category', area)
      .order('starts')
      .then(({ data }) => {
        setClases(data || [])
        setClaseId(data && data.length ? data[0].id : '')
      })
  }, [fecha, area])

  async function cargar() {
    if (!claseId) {
      setInscritos([])
      setPresentes([])
      return
    }
    const [{ data: res }, { data: asis }] = await Promise.all([
      supabase
        .from('bookings')
        .select('student_id, students(full_name, photo_at)')
        .eq('class_id', claseId)
        .eq('class_date', fecha)
        .eq('status', 'confirmada'),
      supabase
        .from('attendance')
        .select('student_id, students(full_name, photo_at)')
        .eq('class_id', claseId)
        .eq('class_date', fecha),
    ])
    const mapa = new Map()
    for (const r of res || []) mapa.set(r.student_id, r.students)
    for (const r of asis || []) mapa.set(r.student_id, r.students)
    setInscritos(
      [...mapa]
        .map(([id, s]) => ({ id, nombre: s?.full_name || '', photo_at: s?.photo_at }))
        .sort((x, y) => x.nombre.localeCompare(y.nombre))
    )
    setPresentes((asis || []).map((r) => r.student_id))
  }

  useEffect(() => {
    cargar()
  }, [claseId, fecha])

  async function marcar(id, presente) {
    setMensaje(null)
    const { error } = presente
      ? await supabase
          .from('attendance')
          .insert({ class_id: claseId, student_id: id, class_date: fecha, marked_by: session.user.id })
      : await supabase
          .from('attendance')
          .delete()
          .eq('class_id', claseId)
          .eq('student_id', id)
          .eq('class_date', fecha)
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    cargar()
  }

  return (
    <div>
      <label htmlFor="p-fecha">Fecha</label>
      <input id="p-fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />

      {clases.length === 0 ? (
        <p className="suave">Ese día no hay clases de {AREAS[area]}.</p>
      ) : (
        <>
          <label htmlFor="p-clase">Clase</label>
          <select id="p-clase" value={claseId} onChange={(e) => setClaseId(Number(e.target.value))}>
            {clases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.starts.slice(0, 5)} · {c.name}
              </option>
            ))}
          </select>

          <h3>
            Presentes: {presentes.length} de {inscritos.length}
          </h3>
          {inscritos.length === 0 && <p className="suave">Nadie se ha apuntado a esta clase.</p>}
          {inscritos.map((a) => (
            <label className="casilla" key={a.id}>
              <input
                type="checkbox"
                checked={presentes.includes(a.id)}
                onChange={(e) => marcar(a.id, e.target.checked)}
              />
              <FotoAlumno alumno={{ id: a.id, full_name: a.nombre, photo_at: a.photo_at }} />
              {a.nombre}
            </label>
          ))}
          {mensaje && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}
        </>
      )}
    </div>
  )
}

function Alumnos({ session, perfil, area }) {
  const [lista, setLista] = useState(null)
  const [bajas, setBajas] = useState([])
  const [mensaje, setMensaje] = useState(null)
  const esAdmin = perfil.role === 'admin'
  const conCinturon = area !== 'mma'

  async function cargar() {
    const { data, error } = await supabase.rpc('alumnos_area', { p_area: area })
    if (error) {
      setMensaje({ tipo: 'error', texto: error.message })
      setLista([])
      return
    }
    setLista(data)
    if (esAdmin) {
      const { data: b } = await supabase
        .from('students')
        .select('id, full_name, enrollments!inner(area)')
        .eq('active', false)
        .eq('enrollments.area', area)
        .order('full_name')
      setBajas(b || [])
    }
  }

  useEffect(() => {
    setLista(null)
    setMensaje(null)
    cargar()
  }, [area])

  async function promocionar(a, sig) {
    if (!window.confirm(`¿Confirmas para ${a.full_name}: ${sig.texto}?`)) return
    setMensaje(null)
    const { error } = await supabase.from('promotions').insert({
      student_id: a.student_id,
      to_belt: sig.belt,
      to_stripes: sig.stripes,
      promoted_by: session.user.id,
    })
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    else setMensaje({ tipo: 'ok', texto: `${a.full_name}: ${sig.texto}.` })
    cargar()
  }

  async function darBaja(a) {
    const { data: otras } = await supabase
      .from('enrollments')
      .select('area')
      .eq('student_id', a.student_id)
      .neq('area', area)
    const sigueEnOtra = (otras || []).length > 0
    const aviso = sigueEnOtra
      ? `¿Dar de baja a ${a.full_name} de ${AREAS[area]}? Seguirá apuntado a su otra disciplina y se conserva su historial.`
      : `¿Dar de baja a ${a.full_name}? Deja de aparecer en las listas y en las cuotas, pero se conserva su historial y podrás reactivarlo.`
    if (!window.confirm(aviso)) return
    const { error } = sigueEnOtra
      ? await supabase.from('enrollments').delete().eq('student_id', a.student_id).eq('area', area)
      : await supabase.from('students').update({ active: false }).eq('id', a.student_id)
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    else setMensaje({ tipo: 'ok', texto: `${a.full_name} dado de baja.` })
    cargar()
  }

  async function reactivar(b) {
    const { error } = await supabase.from('students').update({ active: true }).eq('id', b.id)
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    else setMensaje({ tipo: 'ok', texto: `${b.full_name} reactivado.` })
    cargar()
  }

  async function borrar(id, nombre) {
    if (
      !window.confirm(
        `¿Borrar definitivamente a ${nombre}? Se elimina de TODAS las disciplinas y se pierden su asistencia, sus cinturones y sus pagos. No se puede deshacer.`
      )
    )
      return
    await supabase.storage.from('fotos').remove([`${id}.jpg`])
    const { error } = await supabase.from('students').delete().eq('id', id)
        if (error) setMensaje({ tipo: 'error', texto: error.message })
    else setMensaje({ tipo: 'ok', texto: `${nombre} borrado.` })
    cargar()
  }

  if (lista === null) return <p className="suave">Cargando…</p>

  return (
    <div>
      {mensaje && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}
      <p className="suave">
        {lista.length} {lista.length === 1 ? 'alumno' : 'alumnos'} en {AREAS[area]}
      </p>
      {lista.length === 0 && <p className="suave">Todavía no hay alumnos en esta disciplina.</p>}

      {lista.map((a) => {
        const dias = a.days_since_last
        const nivel = dias === null ? '' : dias >= 30 ? 'atrasado' : dias >= 14 ? 'pendiente' : ''
        const total = Number(a.classes_total)
        const desde = Number(a.classes_since_last)
        const req = reqPara(a.belt_system)
        const sig = conCinturon ? siguiente(a) : null
        const pctGrado = Math.min(100, Math.round((desde / req) * 100))
        const resto = total % HITO_MMA
        const pctHito = Math.round((resto / HITO_MMA) * 100)
        return (
          <div className="clase" key={a.student_id}>
            <div className="fila-foto">
              <FotoAlumno alumno={{ id: a.student_id, full_name: a.full_name, photo_at: a.photo_at }} />
              <div>
                <strong>{a.full_name}</strong>
                <div className="suave">
                  {textoUltima(dias)}{' '}
                  {nivel && <span className={`estado ${nivel}`}>{dias >= 30 ? '+30 días' : '+14 días'}</span>}
                </div>
              </div>
            </div>

            {conCinturon ? (
              <>
                <div className="suave">
                  Cinturón {a.belt} · {a.stripes} {a.stripes === 1 ? 'grado' : 'grados'} · {total} clases en total
                </div>
                <Cinturon belt={a.belt} stripes={a.stripes} />
                <div className="barra">
                  <div style={{ width: `${pctGrado}%` }} />
                </div>
                <div className="suave">
                  {desde} de {req} clases desde el último grado
                </div>
                {desde >= req && <div className="listo">Lista para promoción</div>}
                {sig ? (
                  <button type="button" className="mini" onClick={() => promocionar(a, sig)}>
                    {sig.texto}
                  </button>
                ) : (
                  <p className="suave">Último nivel de su categoría.</p>
                )}
              </>
            ) : (
              <>
                <div className="suave">
                  {total} clases en total · {Number(a.classes_month)} este mes
                </div>
                <div className="barra">
                  <div style={{ width: `${pctHito}%` }} />
                </div>
                <div className="suave">
                  {resto} de {HITO_MMA} clases para el próximo hito
                </div>
              </>
            )}

            {esAdmin && (
              <div>
                <button type="button" className="mini enlace" onClick={() => darBaja(a)}>
                  Dar de baja
                </button>
                <button type="button" className="mini enlace" onClick={() => borrar(a.student_id, a.full_name)}>
                  Borrar
                </button>
              </div>
            )}
          </div>
        )
      })}

      {esAdmin && bajas.length > 0 && (
        <>
          <h3>De baja en {AREAS[area]}</h3>
          {bajas.map((b) => (
            <div className="clase" key={b.id}>
              <strong>{b.full_name}</strong>
              <div>
                <button type="button" className="mini" onClick={() => reactivar(b)}>
                  Reactivar
                </button>
                <button type="button" className="mini enlace" onClick={() => borrar(b.id, b.full_name)}>
                  Borrar definitivamente
                </button>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  )
}

export default function Profesorado({ session, perfil }) {
  const esAdmin = perfil.role === 'admin'
  const [vista, setVista] = useState('lista')
  const [area, setArea] = useState(esAdmin ? 'bjj' : perfil.teacher_area)

  if (!esAdmin && !perfil.teacher_area) {
    return (
      <section>
        <h2>Profesorado</h2>
        <p className="suave">
          Tu cuenta todavía no tiene una disciplina asignada (niños, BJJ o MMA). Pídeselo a la administración.
        </p>
      </section>
    )
  }

  return (
    <section>
      <h2>Profesorado · {AREAS[area]}</h2>
      {esAdmin && (
        <div className="dias">
          {Object.entries(AREAS).map(([clave, texto]) => (
            <button
              key={clave}
              type="button"
              className={area === clave ? 'dia activo' : 'dia'}
              onClick={() => setArea(clave)}
            >
              {texto}
            </button>
          ))}
        </div>
      )}
      <div className="dias">
        <button type="button" className={vista === 'lista' ? 'dia activo' : 'dia'} onClick={() => setVista('lista')}>
          Pasar lista
        </button>
        <button type="button" className={vista === 'alumnos' ? 'dia activo' : 'dia'} onClick={() => setVista('alumnos')}>
          Alumnos
        </button>
      </div>
      {vista === 'lista' ? (
        <PasarLista session={session} area={area} />
      ) : (
        <Alumnos session={session} perfil={perfil} area={area} />
      )}
    </section>
  )
}