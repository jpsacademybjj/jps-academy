import { useState } from 'react'
import { supabase } from './supabase'

function traducir(msg) {
  if (msg.includes('Invalid login credentials')) return 'Email o contraseña incorrectos.'
  if (msg.includes('already registered')) return 'Ese email ya tiene una cuenta.'
  if (msg.includes('at least')) return 'La contraseña debe tener al menos 6 caracteres.'
  if (msg.includes('not confirmed')) return 'Confirma tu email antes de entrar.'
  if (msg.toLowerCase().includes('rate limit')) return 'Demasiados intentos. Espera unos minutos y vuelve a probar.'
  return msg
}

export default function Auth() {
  const [modo, setModo] = useState('entrar')
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mensaje, setMensaje] = useState(null)
  const [enviando, setEnviando] = useState(false)

  function cambiarModo(nuevo) {
    setMensaje(null)
    setModo(nuevo)
  }

  async function enviar(e) {
    e.preventDefault()
    setMensaje(null)
    setEnviando(true)
    if (modo === 'entrar') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMensaje({ tipo: 'error', texto: traducir(error.message) })
    } else if (modo === 'registro') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: nombre, phone: telefono } },
      })
      if (error) setMensaje({ tipo: 'error', texto: traducir(error.message) })
      else if (!data.session)
        setMensaje({ tipo: 'ok', texto: 'Cuenta creada. Revisa tu email para confirmarla y luego entra.' })
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      })
      if (error) setMensaje({ tipo: 'error', texto: traducir(error.message) })
      else
        setMensaje({
          tipo: 'ok',
          texto: 'Si ese email tiene cuenta, recibirás un enlace para crear una contraseña nueva. Mira también el spam.',
        })
    }
    setEnviando(false)
  }

  const registro = modo === 'registro'
  const olvido = modo === 'olvido'
  const subtitulo = registro ? 'Crea tu cuenta de familia' : olvido ? 'Recupera tu contraseña' : 'Entra en tu cuenta'
  const boton = registro ? 'Crear cuenta' : olvido ? 'Enviar enlace' : 'Entrar'

  return (
    <main className="tarjeta">
      <h1>JPS Academy</h1>
      <p className="suave">{subtitulo}</p>
      <form onSubmit={enviar}>
        {registro && (
          <>
            <label htmlFor="nombre">Nombre y apellidos</label>
            <input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
            <label htmlFor="telefono">Teléfono</label>
            <input id="telefono" type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
          </>
        )}
        <label htmlFor="email">Email</label>
        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        {!olvido && (
          <>
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </>
        )}
        {mensaje && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}
        <button disabled={enviando}>{boton}</button>
      </form>

      {modo === 'entrar' && (
        <>
          <button type="button" className="enlace" onClick={() => cambiarModo('olvido')}>
            He olvidado mi contraseña
          </button>
          <button type="button" className="enlace" onClick={() => cambiarModo('registro')}>
            Crear una cuenta nueva
          </button>
        </>
      )}
      {modo !== 'entrar' && (
        <button type="button" className="enlace" onClick={() => cambiarModo('entrar')}>
          Volver a entrar
        </button>
      )}
    </main>
  )
}