export default function Logo({ size = 48, className = '' }) {
  return (
    <img
      src="/logo.svg"
      alt="Pateadores URT"
      width={size}
      height={size}
      className={className}
      style={{ display: 'block' }}
    />
  );
}
