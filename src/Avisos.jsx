import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const PUBLICO = { todos: 'Todos', ninos: 'Niños', adultos: 'Adultos' }

export default function Avisos({ esStaff, session, nuevosDesde }) {  const [lista, setLista] = useState(null)
  const [titulo, setTitulo] = useState('')
  const [texto, setTexto] = useState('')
  const [audiencia, setAudiencia] = useState('todos')
  const [mensaje, setMensaje] = useState(null)
  const [enviando, setEnviando] = useState(false)

  async function cargar() {
    const { data } = await supabase
      .from('announcements')
      .select('id, title, body, audience, created_at, created_by')
      .order('created_at', { ascending: false })
    setLista(data || [])
  }

  useEffect(() => {
    cargar()
  }, [])

  async function publicar(e) {
    e.preventDefault()
    setEnviando(true)
    setMensaje(null)
    const { error } = await supabase
      .from('announcements')
      .insert({ title: titulo, body: texto, audience: audiencia, created_by: session.user.id })
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    else {
      setTitulo('')
      setTexto('')
      setAudiencia('todos')
      cargar()
    }
    setEnviando(false)
  }

  async function borrar(id) {
    if (!window.confirm('¿Borrar este aviso?')) return
    await supabase.from('announcements').delete().eq('id', id)
    cargar()
  }

  return (
    <section>
      <h2>Avisos</h2>

      {esStaff && (
        <form onSubmit={publicar}>
          <label htmlFor="a-titulo">Título</label>
          <input id="a-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} required />
          <label htmlFor="a-texto">Mensaje</label>
          <textarea id="a-texto" rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} required />
          <label htmlFor="a-pub">Dirigido a</label>
          <select id="a-pub" value={audiencia} onChange={(e) => setAudiencia(e.target.value)}>
            <option value="todos">Todos</option>
            <option value="ninos">Niños</option>
            <option value="adultos">Adultos</option>
          </select>
          {mensaje && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}
          <button disabled={enviando}>Publicar aviso</button>
        </form>
      )}

      {lista === null && <p className="suave">Cargando…</p>}
      {lista && lista.length === 0 && <p className="suave">No hay avisos.</p>}
      {lista &&
        lista.map((a) => (
          <div className="clase" key={a.id}>
            <div className="fila-clase">
              <strong>
                {a.title}
                {nuevosDesde && new Date(a.created_at) > new Date(nuevosDesde) && a.created_by !== session.user.id && (
                  <span className="punto">Nuevo</span>
                )}
              </strong>              <span className="suave">
                {new Date(a.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
              </span>
            </div>
            {a.audience !== 'todos' && <div className="suave">Para: {PUBLICO[a.audience]}</div>}
            <p>{a.body}</p>
            {esStaff && (
              <button type="button" className="mini enlace" onClick={() => borrar(a.id)}>
                Borrar
              </button>
            )}
          </div>
        ))}
    </section>
  )
}