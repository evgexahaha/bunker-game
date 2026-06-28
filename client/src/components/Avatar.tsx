export default function Avatar({
  src,
  name,
  size = 40,
}: {
  src?: string;
  name: string;
  size?: number;
}) {
  return (
    <div
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-zinc-700 bg-zinc-800"
      style={{ width: size, height: size }}
    >
      {src ? (
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="font-medium text-zinc-400" style={{ fontSize: size * 0.42 }}>
          {name.trim()[0]?.toUpperCase() || '?'}
        </span>
      )}
    </div>
  );
}
