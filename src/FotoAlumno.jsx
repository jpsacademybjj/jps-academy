import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'

const cache = new Map()

function iniciales(nombre) {
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
}

async function urlFirmada(id, fecha) {
  const clave = `${id}|${fecha}`
  const guardada = cache.get(clave)
  if (guardada && guardada.hasta > Date.now()) return guardada.url
  const { data } = await supabase.storage.from('fotos').createSignedUrl(`${id}.jpg`, 3600)
  if (!data) return null
  cache.set(clave, { url: data.signedUrl, hasta: Date.now() + 50 * 60 * 1000 })
  return data.signedUrl
}

function recortar(archivo) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(archivo)
    img.onload = () => {
      const lado = Math.min(img.width, img.height)
      const canvas = document.createElement('canvas')
      canvas.width = 400
      canvas.height = 400
      canvas
        .getContext('2d')
        .drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 400, 400)
      URL.revokeObjectURL(url)
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la imagen.'))),
        'image/jpeg',
        0.85
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('No se pudo leer la imagen. Prueba con otra foto.'))
    }
    img.src = url
  })
}

export default function FotoAlumno({ alumno, editable = false, grande = false }) {
  const [fecha, setFecha] = useState(alumno.photo_at)
  const [url, setUrl] = useState(null)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState(null)
  const input = useRef(null)

  useEffect(() => {
    let vivo = true
    if (!fecha) {
      setUrl(null)
      return
    }
    urlFirmada(alumno.id, fecha).then((u) => vivo && setUrl(u))
    return () => {
      vivo = false
    }
  }, [alumno.id, fecha])

  async function elegir(e) {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (!archivo) return
    setSubiendo(true)
    setError(null)
    try {
      const imagen = await recortar(archivo)
      const { error: e1 } = await supabase.storage
        .from('fotos')
        .upload(`${alumno.id}.jpg`, imagen, { upsert: true, contentType: 'image/jpeg' })
      if (e1) throw e1
      const ahora = new Date().toISOString()
      const { error: e2 } = await supabase.from('students').update({ photo_at: ahora }).eq('id', alumno.id)
      if (e2) throw e2
      setFecha(ahora)
    } catch (err) {
      setError(err.message)
    }
    setSubiendo(false)
  }

  async function quitar() {
    if (!window.confirm('¿Quitar la foto?')) return
    setSubiendo(true)
    setError(null)
    const { error: e1 } = await supabase.storage.from('fotos').remove([`${alumno.id}.jpg`])
    const { error: e2 } = await supabase.from('students').update({ photo_at: null }).eq('id', alumno.id)
    if (e1 || e2) setError((e1 || e2).message)
    else {
      setFecha(null)
      setUrl(null)
    }
    setSubiendo(false)
  }

  return (
    <div className="foto-caja">
      <div className={grande ? 'foto grande' : 'foto'}>
        {url ? <img src={url} alt={`Foto de ${alumno.full_name}`} /> : <span>{iniciales(alumno.full_name)}</span>}
      </div>
      {editable && (
        <>
          <input ref={input} type="file" accept="image/*" hidden onChange={elegir} />
          <button type="button" className="mini enlace" disabled={subiendo} onClick={() => input.current.click()}>
            {subiendo ? 'Subiendo…' : fecha ? 'Cambiar foto' : 'Añadir foto'}
          </button>
          {fecha && !subiendo && (
            <button type="button" className="mini enlace" onClick={quitar}>
              Quitar
            </button>
          )}
          {error && <p className="aviso error">{error}</p>}
        </>
      )}
    </div>
  )
}