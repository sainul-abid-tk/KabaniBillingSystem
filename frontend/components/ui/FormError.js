export default function FormError({ error }) {
  if (!error?.message) return null;
  return <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">{error.message}</p>;
}
