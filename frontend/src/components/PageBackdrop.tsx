export default function PageBackdrop({ image }: { image?: string }) {
  return (
    <div className="fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {image ? (
        <img
          src={image}
          alt=""
          width={1920}
          height={1080}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="h-full w-full bg-paper-cool" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-ink/45 via-ink/25 to-ink/55" />
    </div>
  );
}
