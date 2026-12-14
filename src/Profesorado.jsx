import { useEffect, useState } from 'react'
import { supabase } from './supabase'

import { reqPara } from './reglas'
const SISTEMAS = {
  adulto: ['blanca', 'azul', 'morada', 'marrón', 'negra'],
  infantil: ['blanca', 'gris', 'amarilla', 'naranja', 'verde'],
}
const SISTEMA_DE = { ninos: 'infantil', bjj: 'adulto' }
const AREAS = { ninos: 'Niños', bjj: 'BJJ', mma: 'MMA' }

function hoyISO() {
  const d = new Date()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mes}-${dia}`
}

function siguiente(a) {
  const orden = SISTEMAS[a.belt_system]
  const max = a.belt === 'negra' ? 6 : 4
  if (a.stripes < max) return { belt: a.belt, stripes: a.stripes + 1, texto: 'Dar grado' }
  const i = orden.indexOf(a.belt)
  if (i >= 0 && i < orden.length - 1) {
    return { belt: orden[i + 1], stripes: 0, texto: `Subir a cinturón ${orden[i + 1]}` }
  }
  return null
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
    let q = supabase
      .from('classes')
      .select('id, name, starts, ends')
      .eq('weekday', weekday)
      .eq('active', true)
      .order('starts')
    if (area) q = q.eq('category', area)
    q.then(({ data }) => {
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
        .select('student_id, students(full_name)')
        .eq('class_id', claseId)
        .eq('class_date', fecha)
        .eq('status', 'confirmada'),
      supabase
        .from('attendance')
        .select('student_id, students(full_name)')
        .eq('class_id', claseId)
        .eq('class_date', fecha),
    ])
    const mapa = new Map()
    for (const r of res || []) mapa.set(r.student_id, r.students?.full_name)
    for (const r of asis || []) mapa.set(r.student_id, r.students?.full_name)
    setInscritos([...mapa].map(([id, nombre]) => ({ id, nombre })))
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
        <p className="suave">Ese día no hay clases{area ? ' de tu área' : ''}.</p>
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
              {a.nombre}
            </label>
          ))}
          {mensaje && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}
        </>
      )}
    </div>
  )
}

function Alumnos({ session, area }) {
  const [lista, setLista] = useState([])
  const [mensaje, setMensaje] = useState(null)

  async function cargar() {
    let q = supabase
      .from('students')
      .select('id, full_name, belt_system, belt, stripes')
      .eq('active', true)
      .order('full_name')
    if (SISTEMA_DE[area]) q = q.eq('belt_system', SISTEMA_DE[area])
    const [{ data: al }, { data: pr }] = await Promise.all([
      q,
      supabase.from('student_progress').select('student_id, classes_since_last, classes_total'),
    ])
    const prog = new Map((pr || []).map((p) => [p.student_id, p]))
    setLista(
      (al || []).map((a) => ({
        ...a,
        desde: Number(prog.get(a.id)?.classes_since_last ?? 0),
        total: Number(prog.get(a.id)?.classes_total ?? 0),
      }))
    )
  }

  useEffect(() => {
    cargar()
  }, [area])

  async function promocionar(a, sig) {
    if (!window.confirm(`¿Confirmas para ${a.full_name}: ${sig.texto}?`)) return
    setMensaje(null)
    const { error } = await supabase.from('promotions').insert({
      student_id: a.id,
      to_belt: sig.belt,
      to_stripes: sig.stripes,
      promoted_by: session.user.id,
    })
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    else setMensaje({ tipo: 'ok', texto: `${a.full_name}: ${sig.texto}.` })
    cargar()
  }

  return (
    <div>
      {mensaje && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}
      {lista.length === 0 && <p className="suave">Todavía no hay alumnos.</p>}
      {lista.map((a) => {
        const sig = siguiente(a)
        return (
          <div className="clase" key={a.id}>
            <strong>{a.full_name}</strong>
            <div className="suave">
              Cinturón {a.belt} · {a.stripes} {a.stripes === 1 ? 'grado' : 'grados'} · {a.total} clases en total
            </div>
            <div className="barra">
              <div style={{ width: `${Math.min(100, (a.desde / reqPara(a.belt_system)) * 100)}%` }} />
            </div>
            <div className="suave">
              {a.desde} de {reqPara(a.belt_system)} clases desde el último grado
            </div>
            {a.desde >= reqPara(a.belt_system) && <div className="listo">Lista para promoción</div>}
            {sig ? (
              <button type="button" className="mini" onClick={() => promocionar(a, sig)}>
                {sig.texto}
              </button>
            ) : (
              <p className="suave">Último nivel de su categoría.</p>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function Profesorado({ session, perfil }) {
  const [vista, setVista] = useState('lista')
  const area = perfil.role === 'admin' ? null : perfil.teacher_area

  if (perfil.role !== 'admin' && !area) {
    return (
      <section>
        <h2>Profesorado</h2>
        <p className="suave">
          Tu cuenta todavía no tiene un área asignada (niños, BJJ o MMA). Pídeselo a la administración.
        </p>
      </section>
    )
  }

  const veAlumnos = area !== 'mma'
  const actual = veAlumnos ? vista : 'lista'

  return (
    <section>
      <h2>Profesorado{area ? ` · ${AREAS[area]}` : ''}</h2>
      {veAlumnos && (
        <div className="dias">
          <button type="button" className={actual === 'lista' ? 'dia activo' : 'dia'} onClick={() => setVista('lista')}>
            Pasar lista
          </button>
          <button type="button" className={actual === 'alumnos' ? 'dia activo' : 'dia'} onClick={() => setVista('alumnos')}>
            Alumnos
          </button>
        </div>
      )}
      {actual === 'lista' ? <PasarLista session={session} area={area} /> : <Alumnos session={session} area={area} />}
    </section>
  )
}