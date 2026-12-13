import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const CINTURONES = {
  adulto: ['blanca', 'azul', 'morada', 'marrón', 'negra'],
  infantil: ['blanca', 'gris', 'amarilla', 'naranja', 'verde'],
}

const VACIO = {
  full_name: '',
  birth_date: '',
  phone: '',
  emergency_contact: '',
  belt_system: 'adulto',
  belt: 'blanca',
  stripes: 0,
  medical_notes: '',
  image_consent: false,
}

export default function Familia({ session }) {
  const [alumnos, setAlumnos] = useState([])
  const [form, setForm] = useState(VACIO)
  const [mensaje, setMensaje] = useState(null)
  const [guardando, setGuardando] = useState(false)

  async function cargar() {
    const { data, error } = await supabase
      .from('students')
      .select('id, full_name, belt, stripes')
      .order('created_at')
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    else setAlumnos(data)
  }

  useEffect(() => {
    cargar()
  }, [])

  function cambiar(campo, valor) {
    setForm((f) => {
      const nuevo = { ...f, [campo]: valor }
      if (campo === 'belt_system') nuevo.belt = 'blanca'
      return nuevo
    })
  }

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    setMensaje(null)
    const { error } = await supabase.from('students').insert({
      family_id: session.user.id,
      full_name: form.full_name,
      birth_date: form.birth_date,
      phone: form.phone || null,
      emergency_contact: form.emergency_contact || null,
      belt_system: form.belt_system,
      belt: form.belt,
      stripes: Number(form.stripes),
      medical_notes: form.medical_notes || null,
      image_consent: form.image_consent,
    })
    if (error) {
      setMensaje({ tipo: 'error', texto: error.message })
    } else {
      setForm(VACIO)
      setMensaje({ tipo: 'ok', texto: 'Alumno registrado.' })
      cargar()
    }
    setGuardando(false)
  }

  return (
    <section>
      <h2>Mi familia</h2>
      {alumnos.length === 0 && <p className="suave">Todavía no has añadido ningún alumno.</p>}
      {alumnos.map((a) => (
        <div className="alumno" key={a.id}>
          <strong>{a.full_name}</strong>
          <div className="suave">
            Cinturón {a.belt} · {a.stripes} {a.stripes === 1 ? 'grado' : 'grados'}
          </div>
        </div>
      ))}

      <h2>Añadir alumno</h2>
      <form onSubmit={guardar}>
        <label htmlFor="f-nombre">Nombre y apellidos</label>
        <input id="f-nombre" value={form.full_name} onChange={(e) => cambiar('full_name', e.target.value)} required />

        <label htmlFor="f-nac">Fecha de nacimiento</label>
        <input id="f-nac" type="date" value={form.birth_date} onChange={(e) => cambiar('birth_date', e.target.value)} required />

        <label htmlFor="f-tel">Teléfono del alumno (opcional)</label>
        <input id="f-tel" type="tel" value={form.phone} onChange={(e) => cambiar('phone', e.target.value)} />

        <label htmlFor="f-emer">Contacto de emergencia (nombre y teléfono)</label>
        <input id="f-emer" value={form.emergency_contact} onChange={(e) => cambiar('emergency_contact', e.target.value)} required />

        <label htmlFor="f-sis">Categoría</label>
        <select id="f-sis" value={form.belt_system} onChange={(e) => cambiar('belt_system', e.target.value)}>
          <option value="adulto">Adulto</option>
          <option value="infantil">Infantil</option>
        </select>

        <div className="fila">
          <div>
            <label htmlFor="f-cin">Cinturón</label>
            <select id="f-cin" value={form.belt} onChange={(e) => cambiar('belt', e.target.value)}>
              {CINTURONES[form.belt_system].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-gra">Grados</label>
            <select id="f-gra" value={form.stripes} onChange={(e) => cambiar('stripes', e.target.value)}>
              {[0, 1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>

        <label htmlFor="f-med">Lesiones o alergias (opcional)</label>
        <textarea id="f-med" rows={2} value={form.medical_notes} onChange={(e) => cambiar('medical_notes', e.target.value)} />

        <label className="casilla">
          <input type="checkbox" checked={form.image_consent} onChange={(e) => cambiar('image_consent', e.target.checked)} />
          Autorizo el uso de imágenes del alumno en las redes de la academia
        </label>

        {mensaje && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}
        <button disabled={guardando}>Registrar alumno</button>
      </form>
    </section>
  )
}