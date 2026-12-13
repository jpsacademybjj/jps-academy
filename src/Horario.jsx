import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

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

export default function Horario() {
  const dias = useMemo(() => proximosDias(7), [])
  const [dia, setDia] = useState(dias[0])
  const [alumnos, setAlumnos] = useState([])
  const [clases, setClases] = useState([])
  const [apuntados, setApuntados] = useState({})
  const [mias, setMias] = useState([])
  const [abierta, setAbierta] = useState(null)
  const [mensaje, setMensaje] = useState(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    supabase
      .from('students')
      .select('id, full_name, belt_system')
      .eq('active', true)
      .order('created_at')
      .then(({ data }) => setAlumnos(data || []))
  }, [])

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
    const mapa = {}
    lista.forEach((c, i) => {
      mapa[c.id] = (rosters[i].data || []).map((r) => r.first_name)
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

  async function reservar(clase, alumno) {
    setMensaje(null)
    const { data, error } = await supabase
      .from('bookings')
      .insert({ class_id: clase.id, student_id: alumno.id, class_date: dia.fecha })
      .select()
      .single()
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    else if (data.status === 'espera')
      setMensaje({ tipo: 'ok', texto: `La clase está llena: ${alumno.full_name} queda en lista de espera.` })
    else setMensaje({ tipo: 'ok', texto: `${alumno.full_name} apuntado a ${clase.name}.` })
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

      {cargando ? (
        <p className="suave">Cargando…</p>
      ) : clases.length === 0 ? (
        <p className="suave">Este día no hay clases.</p>
      ) : (
        clases.map((c) => {
          const nombres = apuntados[c.id] || []
          const llena = nombres.length >= c.capacity
          const elegibles = alumnos.filter((a) =>
            c.category === 'ninos' ? a.belt_system === 'infantil' : a.belt_system === 'adulto'
          )
          return (
            <div className="clase" key={c.id}>
              <div className="fila-clase">
                <strong>
                  {c.starts.slice(0, 5)}–{c.ends.slice(0, 5)} · {c.name}
                </strong>
                <span className="suave">
                  {nombres.length}/{c.capacity}
                </span>
              </div>
              {llena && <p className="suave">Completa: las nuevas reservas pasan a lista de espera.</p>}

              {elegibles.length === 0 ? (
                <p className="suave">
                  {c.category === 'ninos'
                    ? 'Añade un alumno infantil en Mi familia para reservar.'
                    : 'Añade un alumno adulto en Mi familia para reservar.'}
                </p>
              ) : (
                elegibles.map((a) => {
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
                })
              )}

              <button type="button" className="mini enlace" onClick={() => setAbierta(abierta === c.id ? null : c.id)}>
                {abierta === c.id ? 'Ocultar' : 'Ver'} quién va
              </button>
              {abierta === c.id && (
                <p className="suave">{nombres.length ? nombres.join(', ') : 'Nadie todavía.'}</p>
              )}
            </div>
          )
        })
      )}
    </section>
  )
}