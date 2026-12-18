import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import FotoAlumno from './FotoAlumno'
import { colorBase } from './Cinturon'

const AREAS = { bjj: 'BJJ', mma: 'MMA', ninos: 'Niños' }
const PERIODOS = { mes: 'Este mes', anterior: 'Mes anterior', anio: 'Este año', todo: 'Desde siempre' }

function iso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function rango(p) {
  const hoy = new Date()
  if (p === 'mes') return [iso(new Date(hoy.getFullYear(), hoy.getMonth(), 1)), iso(hoy)]
  if (p === 'anterior')
    return [iso(new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1)), iso(new Date(hoy.getFullYear(), hoy.getMonth(), 0))]
  if (p === 'anio') return [`${hoy.getFullYear()}-01-01`, iso(hoy)]
  return ['2000-01-01', iso(hoy)]
}

function Datos({ f, area }) {
  return (
    <div className="suave">
      {area !== 'mma' && <span className="punto-cinturon" style={{ background: colorBase(f.belt) }} />}
      {area !== 'mma' && 'Cinturón · '}
      {f.clases} {f.clases === 1 ? 'clase' : 'clases'}
    </div>
  )
}

export default function Ranking({ alumno, propios }) {
  const areas = alumno.areas
  const [area, setArea] = useState(areas[0])
  const [periodo, setPeriodo] = useState('mes')
  const [filas, setFilas] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let vivo = true
    setFilas(null)
    setError(null)
    const [desde, hasta] = rango(periodo)
    supabase.rpc('ranking_area', { p_area: area, p_desde: desde, p_hasta: hasta }).then(({ data, error }) => {
      if (!vivo) return
      if (error) {
        setError(error.message)
        return
      }
      const con = data.map((f) => ({ ...f, clases: Number(f.clases) })).filter((f) => f.clases > 0)
      setFilas(con.map((f) => ({ ...f, pos: 1 + con.filter((x) => x.clases > f.clases).length })))
    })
    return () => {
      vivo = false
    }
    }, [area, periodo, alumno.image_consent])

  const top = (filas || []).slice(0, 3)
  const resto = (filas || []).slice(3)
  const foto = (f, grande) => (
    <div className="corona-caja">
      <FotoAlumno alumno={{ id: f.student_id, full_name: f.nombre, photo_at: f.photo_at }} grande={grande} />
      {f.pos === 1 && (
        <span className="corona" role="img" aria-label="Primer puesto">
          👑
        </span>
      )}
    </div>
  )

  return (
    <div>
      {areas.length > 1 && (
        <div className="dias">
          {areas.map((a) => (
            <button key={a} type="button" className={a === area ? 'dia activo' : 'dia'} onClick={() => setArea(a)}>
              {AREAS[a]}
            </button>
          ))}
        </div>
      )}

      <label htmlFor="r-periodo">Período</label>
      <select id="r-periodo" value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
        {Object.entries(PERIODOS).map(([clave, texto]) => (
          <option key={clave} value={clave}>
            {texto}
          </option>
        ))}
      </select>

            {!alumno.ranking_ok && (
        <p className="aviso">
          {alumno.full_name} no aparece en el ranking. Puedes activarlo en la pestaña Actividad.
        </p>
      )}
      {error && <p className="aviso error">{error}</p>}
      {filas === null && !error && <p className="suave">Cargando…</p>}
      {filas && filas.length === 0 && (
        <p className="suave">Todavía no hay asistencias de {AREAS[area]} en este período.</p>
      )}

      {top.length > 0 && (
        <>
          <h3>Top 3 · {AREAS[area]}</h3>
          <div className={`tarjeta-top primero${propios.includes(top[0].student_id) ? ' mio' : ''}`}>
            {foto(top[0], true)}
            <div className="nombre-top">
              <span className="pos">{top[0].pos}</span> {top[0].nombre}
            </div>
            <Datos f={top[0]} area={area} />
          </div>
          {top.length > 1 && (
            <div className="fila-top">
              {top.slice(1).map((f) => (
                <div className={`tarjeta-top${propios.includes(f.student_id) ? ' mio' : ''}`} key={f.student_id}>
                  {foto(f, false)}
                  <div className="nombre-top">
                    <span className="pos">{f.pos}</span> {f.nombre}
                  </div>
                  <Datos f={f} area={area} />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {resto.length > 0 && (
        <>
          <h3>Ranking</h3>
          {resto.map((f) => (
            <div className={`fila-rank${propios.includes(f.student_id) ? ' mio' : ''}`} key={f.student_id}>
              <span className="pos">{f.pos}</span>
              <FotoAlumno alumno={{ id: f.student_id, full_name: f.nombre, photo_at: f.photo_at }} />
              <div>
                <strong>{f.nombre}</strong>
                <Datos f={f} area={area} />
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  )
}