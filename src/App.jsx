import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Auth from './Auth'
import Home from './Home'
import NuevaClave from './NuevaClave'

export default function App() {
  const [session, setSession] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [recuperando, setRecuperando] = useState(() => window.location.hash.includes('type=recovery'))

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setCargando(false)
    })
    const { data } = supabase.auth.onAuthStateChange((evento, nuevaSesion) => {
      if (evento === 'PASSWORD_RECOVERY') setRecuperando(true)
      setSession(nuevaSesion)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  function terminarRecuperacion() {
    setRecuperando(false)
    window.history.replaceState(null, '', window.location.pathname)
  }

  if (cargando) return <p className="centrado">Cargando…</p>
  if (recuperando && session) return <NuevaClave onTerminar={terminarRecuperacion} />
  return session ? <Home session={session} /> : <Auth />
}