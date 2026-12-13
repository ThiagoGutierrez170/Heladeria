import { Link, Outlet } from 'react-router-dom';

export default function RutaPrivada({ permitida }) {
  return permitida ? <Outlet /> : <div role="alert">
    <p>Acceso prohibido para esta cuenta.</p>
    <Link to="/">Volver al inicio</Link>
  </div>;
}
