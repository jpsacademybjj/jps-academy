import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Auth from './Auth'
import Home from './Home'

export default function App() {
  const [session, setSession] = useState(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setCargando(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      setSession(nuevaSesion)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (cargando) return <p className="centrado">Cargando…</p>
  return session ? <Home session={session} /> : <Auth />
}