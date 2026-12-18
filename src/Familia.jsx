import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import FotoAlumno from './FotoAlumno'
const CINTURONES = {
  adulto: ['blanco', 'azul', 'morado', 'marrón', 'negro'],
  infantil: [
    'blanco',
    'gris y blanco',
    'gris',
    'gris y negro',
    'amarillo y blanco',
    'amarillo',
    'amarillo y negro',
    'naranja y blanco',
    'naranja',
    'naranja y negro',
    'verde y blanco',
    'verde',
    'verde y negro',
  ],
}

const VACIO = {
  full_name: '',
  birth_date: '',
  phone: '',
  emergency_contact: '',
  belt_system: 'adulto',
  bjj: true,
  mma: false,
  belt: 'blanco',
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
            .select('id, full_name, belt, stripes, belt_system, photo_at, enrollments(area)')
      .eq('family_id', session.user.id)
      .eq('active', true)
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
      if (campo === 'belt_system') nuevo.belt = 'blanco'
      return nuevo
    })
  }

  async function guardar(e) {
    e.preventDefault()
    setMensaje(null)
    const infantil = form.belt_system === 'infantil'
    const areas = infantil ? ['ninos'] : [form.bjj && 'bjj', form.mma && 'mma'].filter(Boolean)
    if (areas.length === 0) {
      setMensaje({ tipo: 'error', texto: 'Elige al menos una disciplina: BJJ o MMA.' })
      return
    }
    const llevaCinturon = infantil || form.bjj
    setGuardando(true)
    const { data: nuevo, error } = await supabase
      .from('students')
      .insert({
        family_id: session.user.id,
        full_name: form.full_name,
        birth_date: form.birth_date,
        phone: form.phone || null,
        emergency_contact: form.emergency_contact || null,
        belt_system: form.belt_system,
        belt: llevaCinturon ? form.belt : 'blanco',
        stripes: llevaCinturon ? Number(form.stripes) : 0,
        medical_notes: form.medical_notes || null,
        image_consent: form.image_consent,
      })
      .select('id')
      .single()
    if (error) {
      setMensaje({ tipo: 'error', texto: error.message })
      setGuardando(false)
      return
    }
    const { error: error2 } = await supabase
      .from('enrollments')
      .insert(areas.map((area) => ({ student_id: nuevo.id, area })))
    if (error2) {
      setMensaje({ tipo: 'error', texto: error2.message })
    } else {
      setForm(VACIO)
      setMensaje({ tipo: 'ok', texto: 'Alumno registrado.' })
    }
    cargar()
    setGuardando(false)
  }

  async function cambiarArea(alumno, area, activo) {
    setMensaje(null)
    const actuales = alumno.enrollments.map((e) => e.area)
    if (!activo && actuales.length === 1) {
      setMensaje({ tipo: 'error', texto: 'Cada alumno debe tener al menos una disciplina.' })
      return
    }
    const { error } = activo
      ? await supabase.from('enrollments').insert({ student_id: alumno.id, area })
      : await supabase.from('enrollments').delete().eq('student_id', alumno.id).eq('area', area)
    if (error) setMensaje({ tipo: 'error', texto: error.message })
    cargar()
  }

  const infantil = form.belt_system === 'infantil'
  const llevaCinturon = infantil || form.bjj

  return (
    <section>
      <h2>Mi familia</h2>
      {alumnos.length === 0 && <p className="suave">Todavía no has añadido ningún alumno.</p>}
      {alumnos.map((a) => {
        const areas = a.enrollments.map((e) => e.area)
        const conCinturon = areas.includes('bjj') || areas.includes('ninos')
        return (
          <div className="alumno" key={a.id}>
            <div className="fila-foto">
              <FotoAlumno alumno={a} />
              <strong>{a.full_name}</strong>
            </div>            {conCinturon && (
              <div className="suave">
                Cinturón {a.belt} · {a.stripes} {a.stripes === 1 ? 'grado' : 'grados'}
              </div>
            )}
            {a.belt_system === 'infantil' ? (
              <div className="suave">Disciplina: Niños</div>
            ) : (
              <div className="fila">
                <label className="casilla">
                  <input
                    type="checkbox"
                    checked={areas.includes('bjj')}
                    onChange={(e) => cambiarArea(a, 'bjj', e.target.checked)}
                  />
                  BJJ
                </label>
                <label className="casilla">
                  <input
                    type="checkbox"
                    checked={areas.includes('mma')}
                    onChange={(e) => cambiarArea(a, 'mma', e.target.checked)}
                  />
                  MMA
                </label>
              </div>
            )}
          </div>
        )
      })}

      {mensaje && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}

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

        {!infantil && (
          <>
            <p className="suave" style={{ margin: '14px 0 0' }}>Disciplinas en las que entrena</p>
            <div className="fila">
              <label className="casilla">
                <input type="checkbox" checked={form.bjj} onChange={(e) => cambiar('bjj', e.target.checked)} />
                BJJ y grappling
              </label>
              <label className="casilla">
                <input type="checkbox" checked={form.mma} onChange={(e) => cambiar('mma', e.target.checked)} />
                MMA
              </label>
            </div>
          </>
        )}

        {llevaCinturon && (
          <div className="fila">
            <div>
              <label htmlFor="f-cin">Cinturón</label>
              <select id="f-cin" value={form.belt} onChange={(e) => cambiar('belt', e.target.value)}>
                {CINTURONES[form.belt_system].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-gra">Grados</label>
              <select id="f-gra" value={form.stripes} onChange={(e) => cambiar('stripes', e.target.value)}>
                {[0, 1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <label htmlFor="f-med">Lesiones o alergias (opcional)</label>
        <textarea id="f-med" rows={2} value={form.medical_notes} onChange={(e) => cambiar('medical_notes', e.target.value)} />

        <label className="casilla">
          <input type="checkbox" checked={form.image_consent} onChange={(e) => cambiar('image_consent', e.target.checked)} />
          Autorizo el uso de la foto del alumno en la app (ranking y listas de clase) y de imágenes en las redes de la academia
        </label>

        <button disabled={guardando}>Registrar alumno</button>
      </form>
    </section>
  )
}