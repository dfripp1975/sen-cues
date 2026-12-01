import { Link } from 'react-router-dom';
export function NotFound() {
  return (
    <div className="container-x py-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 text-3xl font-extrabold">We couldn’t find that page</h1>
      <p className="mt-3 text-slate-700">It may have moved, or the link may be mistyped.</p>
      <div className="mt-6 flex justify-center gap-3"><Link to="/" className="btn-dark">Go home</Link><Link to="/tools" className="btn-outline">Browse tools</Link></div>
    </div>
  );
}
