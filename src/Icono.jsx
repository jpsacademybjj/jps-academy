const FORMAS = {
  horario: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  perfil: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 21c.7-4 3.7-6 7.5-6s6.8 2 7.5 6" />
    </>
  ),
  familia: (
    <>
      <circle cx="12" cy="7.5" r="3" />
      <path d="M6.5 20c.4-3.6 2.7-5.5 5.5-5.5s5.1 1.9 5.5 5.5" />
      <circle cx="4.5" cy="11" r="2" />
      <path d="M1.5 19c.2-2.4 1.3-3.7 3-3.9" />
      <circle cx="19.5" cy="11" r="2" />
      <path d="M22.5 19c-.2-2.4-1.3-3.7-3-3.9" />
    </>
  ),
  pagos: (
    <>
      <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" />
      <path d="M2.5 10h19M6.5 15h4" />
      <text x="17" y="16.5" fontSize="6.5" textAnchor="middle" fill="currentColor" stroke="none" fontWeight="700">
        €
      </text>
    </>
  ),
  avisos: (
    <>
      <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
      <path d="M3.5 9.5a8.5 8.5 0 0 1 2-3.5M20.5 9.5a8.5 8.5 0 0 0-2-3.5" />
    </>
  ),
  tienda: <path d="M8 4 3 7.5l2.2 4 2.3-1.2V20h9V10.3l2.3 1.2 2.2-4L16 4c-.5 1.5-2 2.3-4 2.3S8.5 5.5 8 4z" />,
  staff: (
    <>
      <path d="M2 9.5 12 5l10 4.5-10 4.5z" />
      <path d="M6 11.8V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.2" />
      <path d="M22 9.5V15" />
    </>
  ),
  usuarios: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" />
      <circle cx="17" cy="9" r="2.8" />
      <path d="M16.5 14.6c2.8-.2 4.7 1.4 5.2 4.4" />
    </>
  ),
}

export default function Icono({ clave }) {
  return (
    <svg
      className="icono"
      width="20"
      height="20"
            viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {FORMAS[clave]}
    </svg>
  )
}