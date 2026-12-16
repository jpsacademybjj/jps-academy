import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const ETIQ = { pagado: 'Pagado', pendiente: 'Pendiente', atrasado: 'Atrasado' }
const PRIORIDAD = { atrasado: 0, pendiente: 1, pagado: 2 }
const AREAS = { bjj: 'BJJ', mma: 'MMA', ninos: 'Niños' }
const IMPORTE_INICIAL = { bjj: '40', mma: '35', ninos: '40' }

function mesActual() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function hoyISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function nombreMes(periodo) {
  const [y, m] = periodo.split('-')
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
}

function Estado({ e }) {
  return <span className={`estado ${e}`}>{ETIQ[e]}</span>
}

function MisPagos() {
  const [pagos, setPagos] = useState(null)

  useEffect(() => {
    supabase
      .from('payments')
      .select('id, period, amount, status, area, students(full_name)')
      .order('period', { ascending: false })
      .then(({ data }) => setPagos(data || []))
  }, [])

  if (!pagos) return <p className="suave">Cargando…</p>
  if (pagos.length === 0) return <p className="suave">Todavía no hay cuotas.</p>
  return pagos.map((p) => (
    <div className="clase" key={p.id}>
      <div className="fila-clase">
        <strong>{p.students?.full_name}</strong>
        <Estado e={p.status} />
      </div>
      <div className="suave">
        {nombreMes(p.period)} · {AREAS[p.area]} · {p.amount} €
      </div>
    </div>
  ))
}

function PagosAdmin() {
  const [area, setArea] = useState('bjj')
  const [mes, setMes] = useState(mesActual())
  const [importes, setImportes] = useState(IMPORTE_INICIAL)
  const [metodo, setMetodo] = useState('bizum')
  const [pagos, setPagos] = useState([])
  const [mensaje, setMensaje] = useState(null)

  async function cargar() {
    const { data } = await supabase
      .from('payments')
      .select('id, amount, status, students(full_name)')
      .eq('period', `${mes}-01`)
      .eq('area', area)
    const ordenados = (data || []).sort(
      (a, b) =>
        PRIORIDAD[a.status] - PRIORIDAD[b.status] ||
        (a.students?.full_name || '').localeCompare(b.students?.full_name || '')
    )
    setPagos(ordenados)
  }

  useEffect(() => {
    setMensaje(null)
    cargar()
  }, [mes, area])

  async function generar() {
    setMensaje(null)
    const { data, error } = await supabase.rpc('generar_cuotas', {
      p_mes: `${mes}-01`,
      p_importe: Number(importes[area]),
      p_area: area,
    })
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    else setMensaje({ tipo: 'ok', texto: `Cuotas creadas: ${data}.` })
    cargar()
  }

  async function cambiar(p, cambios) {
    const { error } = await supabase.from('payments').update(cambios).eq('id', p.id)
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    cargar()
  }

  async function borrar(p) {
    const aviso =
      p.status === 'pagado'
        ? `La cuota de ${p.students?.full_name} está marcada como pagada. ¿Seguro que quieres borrarla?`
        : `¿Borrar la cuota de ${p.students?.full_name}?`
    if (!window.confirm(aviso)) return
    const { error } = await supabase.from('payments').delete().eq('id', p.id)
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    cargar()
  }

  async function borrarSinCobrar() {
    const n = pagos.filter((p) => p.status !== 'pagado').length
    if (n === 0) return
    if (
      !window.confirm(
        `¿Borrar las ${n} cuotas sin cobrar de ${AREAS[area]} en ${nombreMes(`${mes}-01`)}? Las ya pagadas no se tocan.`
      )
    )
      return
    const { error } = await supabase
      .from('payments')
      .delete()
      .eq('period', `${mes}-01`)
      .eq('area', area)
      .neq('status', 'pagado')
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    else setMensaje({ tipo: 'ok', texto: `Cuotas borradas: ${n}.` })
    cargar()
  }

  const cobrado = pagos.filter((p) => p.status === 'pagado').reduce((s, p) => s + Number(p.amount), 0)
  const porCobrar = pagos.filter((p) => p.status !== 'pagado').reduce((s, p) => s + Number(p.amount), 0)

  return (
    <div>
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

      <label htmlFor="g-mes">Mes</label>
      <input id="g-mes" type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
      <div className="fila">
        <div>
          <label htmlFor="g-imp">Cuota de {AREAS[area]} (€)</label>
          <input
            id="g-imp"
            type="number"
            min="0"
            step="0.5"
            value={importes[area]}
            onChange={(e) => setImportes({ ...importes, [area]: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="g-met">Método de cobro</label>
          <select id="g-met" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
            <option value="bizum">Bizum</option>
            <option value="efectivo">Efectivo</option>
            <option value="transferencia">Transferencia</option>
            <option value="tarjeta">Tarjeta</option>
          </select>
        </div>
      </div>
      <button type="button" onClick={generar}>
        Generar cuotas de {AREAS[area]} · {nombreMes(`${mes}-01`)}
      </button>
      {mensaje && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}

      <button type="button" className="mini sec" onClick={borrarSinCobrar}>
        Borrar las cuotas sin cobrar de este mes
      </button>

      <div className="resumen">
        <div>
          <strong>{cobrado} €</strong>
          <span className="suave">cobrado</span>
        </div>
        <div>
          <strong>{porCobrar} €</strong>
          <span className="suave">por cobrar</span>
        </div>
        <div>
          <strong>{pagos.filter((p) => p.status === 'atrasado').length}</strong>
          <span className="suave">atrasados</span>
        </div>
      </div>

      {pagos.length === 0 && (
        <p className="suave">No hay cuotas de {AREAS[area]} este mes. Pulsa el botón para generarlas.</p>
      )}
      {pagos.map((p) => (
        <div className="clase" key={p.id}>
          <div className="fila-clase">
            <strong>{p.students?.full_name}</strong>
            <Estado e={p.status} />
          </div>
          <div className="suave">{p.amount} €</div>
          <button type="button" className="mini enlace" onClick={() => borrar(p)}>
            Borrar cuota
          </button>
          {p.status !== 'pagado' && (
            <button
              type="button"
              className="mini"
              onClick={() => cambiar(p, { status: 'pagado', method: metodo, paid_at: hoyISO() })}
            >
              Marcar pagado
            </button>
          )}
          {p.status === 'pendiente' && (
            <button type="button" className="mini sec" onClick={() => cambiar(p, { status: 'atrasado' })}>
              Marcar atrasado
            </button>
          )}
          {p.status === 'pagado' && (
            <button
              type="button"
              className="mini enlace"
              onClick={() => cambiar(p, { status: 'pendiente', method: null, paid_at: null })}
            >
              Deshacer
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

export default function Pagos({ esAdmin }) {
  return (
    <section>
      <h2>{esAdmin ? 'Pagos' : 'Mis pagos'}</h2>
      {esAdmin ? <PagosAdmin /> : <MisPagos />}
    </section>
  )
}