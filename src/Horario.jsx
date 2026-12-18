import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import FotoAlumno from './FotoAlumno'

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const NOMBRE_AREA = { ninos: 'Niños', bjj: 'BJJ', mma: 'MMA' }

function fechaLocal(d) {
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mes}-${dia}`
}

function proximosDias(n) {
  const hoy = new Date()
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i)
    return {
      fecha: fechaLocal(d),
      etiqueta: DIAS[d.getDay()],
      numero: d.getDate(),
      weekday: ((d.getDay() + 6) % 7) + 1, // 1 = lunes ... 7 = domingo
    }
  })
}

export default function Horario({ session, perfil }) {
  const dias = useMemo(() => proximosDias(7), [])
  const [dia, setDia] = useState(dias[0])
  const [alumnos, setAlumnos] = useState(null)
  const [clases, setClases] = useState([])
  const [apuntados, setApuntados] = useState({})
  const [mias, setMias] = useState([])
  const [abierta, setAbierta] = useState(null)
  const [mensaje, setMensaje] = useState(null)
  const [errorLista, setErrorLista] = useState(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    supabase
      .from('students')
      .select('id, full_name, enrollments(area)')
      .eq('family_id', session.user.id)
      .eq('active', true)
      .order('created_at')
      .then(({ data }) => setAlumnos(data || []))
  }, [session.user.id])

  async function cargarDia(d) {
    setCargando(true)
    const { data: cls } = await supabase
      .from('classes')
      .select('id, name, category, starts, ends, capacity')
      .eq('weekday', d.weekday)
      .eq('active', true)
      .order('starts')
    const lista = cls || []
    const rosters = await Promise.all(
      lista.map((c) => supabase.rpc('class_roster', { p_class_id: c.id, p_date: d.fecha }))
    )
    const fallo = rosters.find((r) => r.error)
    setErrorLista(fallo ? fallo.error.message : null)
    const mapa = {}
    lista.forEach((c, i) => {
      mapa[c.id] = rosters[i].data || []
    })
    const { data: res } = await supabase
      .from('bookings')
      .select('id, class_id, student_id, status')
      .eq('class_date', d.fecha)
    setClases(lista)
    setApuntados(mapa)
    setMias(res || [])
    setCargando(false)
  }

  useEffect(() => {
    cargarDia(dia)
  }, [dia])

  const esProfeDe = (c) =>
    perfil?.role === 'admin' || (perfil?.role === 'profesor' && perfil?.teacher_area === c.category)
  const elegiblesDe = (c) => (alumnos || []).filter((a) => a.enrollments.some((e) => e.area === c.category))

  async function reservar(clase, alumno) {
    setMensaje(null)
    const { data, error } = await supabase
      .from('bookings')
      .insert({ class_id: clase.id, student_id: alumno.id, class_date: dia.fecha })
      .select()
      .single()
    if (error) {
      const texto =
        error.code === '42501' ? 'Ese alumno no está apuntado a la disciplina de esta clase.' : error.message
      setMensaje({ tipo: 'error', texto })
    } else if (data.status === 'espera') {
      setMensaje({ tipo: 'ok', texto: `${alumno.full_name} queda en lista de espera.` })
    } else {
      setMensaje({ tipo: 'ok', texto: `${alumno.full_name} apuntado a ${clase.name}.` })
    }
    cargarDia(dia)
  }

  async function cancelar(reserva) {
    setMensaje(null)
    const { data, error } = await supabase.from('bookings').delete().eq('id', reserva.id).select()
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    else if (data.length === 0)
      setMensaje({ tipo: 'error', texto: 'No se pudo cancelar. Falta el permiso de borrado en la base de datos.' })
    else setMensaje({ tipo: 'ok', texto: 'Reserva cancelada.' })
    cargarDia(dia)
  }

  return (
    <section>
      <h2>Horario y reservas</h2>
      <div className="dias">
        {dias.map((d) => (
          <button
            key={d.fecha}
            type="button"
            className={d.fecha === dia.fecha ? 'dia activo' : 'dia'}
            onClick={() => setDia(d)}
          >
            {d.etiqueta}
            <br />
            {d.numero}
          </button>
        ))}
      </div>

      {mensaje && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}
      {errorLista && <p className="aviso error">No se pudo cargar quién va: {errorLista}</p>}

      {cargando || alumnos === null ? (
        <p className="suave">Cargando…</p>
      ) : clases.length === 0 ? (
        <p className="suave">Este día no hay clases.</p>
      ) : (
        clases.map((c) => {
          const elegibles = elegiblesDe(c)
          const ver = elegibles.length > 0 || esProfeDe(c)
          const quien = apuntados[c.id] || []
          return (
            <div className="clase" key={c.id}>
              <div className="fila-clase">
                <strong>
                  {c.starts.slice(0, 5)}–{c.ends.slice(0, 5)} · {c.name}
                </strong>
                <span className="suave">{NOMBRE_AREA[c.category]}</span>
              </div>

              {elegibles.length === 0
                ? !ver && (
                    <p className="suave">
                      Esta clase es de {NOMBRE_AREA[c.category]} y ninguno de tus alumnos está apuntado a esa
                      disciplina. Puedes cambiarlo en «Mi familia».
                    </p>
                  )
                : elegibles.map((a) => {
                    const r = mias.find((x) => x.class_id === c.id && x.student_id === a.id)
                    return r ? (
                      <button key={a.id} type="button" className="mini sec" onClick={() => cancelar(r)}>
                        {r.status === 'espera' ? 'En espera' : 'Apuntado'}: {a.full_name} · cancelar
                      </button>
                    ) : (
                      <button key={a.id} type="button" className="mini" onClick={() => reservar(c, a)}>
                        Apuntar a {a.full_name}
                      </button>
                    )
                  })}

              {ver && c.category === 'ninos' && (
                <p className="suave">
                  {quien.length
                    ? `Van: ${quien.map((q) => q.nombre).join(', ')}`
                    : 'Todavía no se ha apuntado nadie.'}
                </p>
              )}

              {ver && c.category !== 'ninos' && (
                <>
                  <div>
                    <button
                      type="button"
                      className="mini enlace"
                      onClick={() => setAbierta(abierta === c.id ? null : c.id)}
                    >
                      {abierta === c.id ? 'Ocultar quién va' : 'Ver quién va'}
                    </button>
                  </div>
                  {abierta === c.id && (
                    <div className="lista-van">
                      {quien.length === 0 && <p className="suave">Todavía no se ha apuntado nadie.</p>}
                      {quien.map((q, i) => (
                        <div className="fila-van" key={q.foto_id || `${q.nombre}-${i}`}>
                          <FotoAlumno
                            alumno={{ id: q.foto_id || 'sin-foto', full_name: q.nombre, photo_at: q.photo_at }}
                          />
                          <span>{q.nombre}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )
        })
      )}
    </section>
  )
}