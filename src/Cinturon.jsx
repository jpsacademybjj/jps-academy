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

export default function Cinturon({ belt, stripes }) {
  const [base, franja] = belt.split(' y ')
  return (
    <div className="belt" role="img" aria-label={`Cinturón ${belt}, ${stripes} grados`}>
      <span className="bar" style={{ background: BASE[base] || '#ececec' }}>
        {franja && <span className="franja" style={{ background: BASE[franja] }} />}
      </span>
      <span className={base === 'negro' ? 'tab roja' : 'tab'}>
        {Array.from({ length: stripes }, (_, i) => (
          <i key={i} />
        ))}
      </span>
    </div>
  )
}