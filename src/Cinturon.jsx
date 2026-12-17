const BASE = {
  blanco: '#ececec',
  gris: '#8a8f98',
  amarillo: '#f2c200',
  naranja: '#f07d1a',
  verde: '#2e9e4f',
  azul: '#1e5bd8',
  morado: '#7b3fb5',
  marrón: '#6b4226',
  negro: '#111111',
}

const ALIAS = { blanca: 'blanco', morada: 'morado', negra: 'negro', amarilla: 'amarillo' }
const color = (nombre) => BASE[ALIAS[nombre] || nombre]

export function colorBase(belt) {
  return color(belt.trim().toLowerCase().split(' y ')[0]) || '#ececec'
}

export default function Cinturon({ belt, stripes }) {
  const [base, franja] = belt.trim().toLowerCase().split(' y ')
  const principal = ALIAS[base] || base
  return (
    <div className="belt" role="img" aria-label={`Cinturón ${belt}, ${stripes} grados`}>
      <span className="bar" style={{ background: color(base) || '#ececec' }}>
        {franja && <span className="franja" style={{ background: color(franja) || '#111111' }} />}
      </span>
      <span className={principal === 'negro' ? 'tab roja' : 'tab'}>
        {Array.from({ length: stripes }, (_, i) => (
          <i key={i} />
        ))}
      </span>
    </div>
  )
}