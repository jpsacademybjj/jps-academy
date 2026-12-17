import { useEffect, useState } from 'react'
import { supabase } from './supabase'

function enlaceSeguro(texto) {
  try {
    const u = new URL(texto)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null
  } catch {
    return null
  }
}

export default function Tienda({ esAdmin }) {
  const [lista, setLista] = useState(null)
  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [url, setUrl] = useState('')
  const [mensaje, setMensaje] = useState(null)
  const [guardando, setGuardando] = useState(false)

  async function cargar() {
    const { data } = await supabase
      .from('gear_links')
      .select('id, title, description, url')
      .order('sort_order')
      .order('created_at')
    setLista(data || [])
  }

  useEffect(() => {
    cargar()
  }, [])

  async function agregar(e) {
    e.preventDefault()
    const limpio = enlaceSeguro(url.trim())
    if (!limpio) {
      setMensaje({ tipo: 'error', texto: 'Escribe una dirección válida que empiece por https://' })
      return
    }
    setGuardando(true)
    setMensaje(null)
    const { error } = await supabase.from('gear_links').insert({
      title: titulo,
      description: descripcion || null,
      url: limpio,
      sort_order: (lista?.length || 0) + 1,
    })
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    else {
      setTitulo('')
      setDescripcion('')
      setUrl('')
      cargar()
    }
    setGuardando(false)
  }

  async function borrar(id, nombre) {
    if (!window.confirm(`¿Borrar «${nombre}»?`)) return
    await supabase.from('gear_links').delete().eq('id', id)
    cargar()
  }

  return (
    <section>
      <h2>Equipación</h2>
      <p className="suave">Equipaciones del equipo de JPS Academy. Los enlaces se abren en la web de la tienda.</p>

      {lista === null && <p className="suave">Cargando…</p>}
      {lista && lista.length === 0 && <p className="suave">Todavía no hay enlaces.</p>}
      {lista &&
        lista.map((g) => {
          const seguro = enlaceSeguro(g.url)
          return (
            <div className="clase" key={g.id}>
              <strong>{g.title}</strong>
              {g.description && <p className="suave">{g.description}</p>}
              {seguro && (
                <a className="btn-enlace" href={seguro} target="_blank" rel="noopener noreferrer">
                  Comprar
                </a>
              )}
              {esAdmin && (
                <button type="button" className="mini enlace" onClick={() => borrar(g.id, g.title)}>
                  Borrar
                </button>
              )}
            </div>
          )
        })}

      {esAdmin && (
        <form onSubmit={agregar}>
          <h3>Añadir enlace</h3>
          <label htmlFor="t-titulo">Nombre</label>
          <input id="t-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} required />
          <label htmlFor="t-desc">Descripción (opcional)</label>
          <input id="t-desc" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
          <label htmlFor="t-url">Enlace de compra</label>
          <input id="t-url" type="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} required />
          {mensaje && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}
          <button disabled={guardando}>Añadir enlace</button>
        </form>
      )}
    </section>
  )
}