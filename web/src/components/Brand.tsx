import { Link } from 'react-router';

export function Brand() {
  return (
    <Link
      to="/"
      className="flex items-center gap-2 text-lg font-semibold tracking-tight text-ink"
    >
      <img
        src="/logo-128.png"
        alt=""
        className="h-8 w-8 rounded-lg object-cover"
      />
      flashnotes
    </Link>
  );
}
