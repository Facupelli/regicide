export function Wordmark() {
  return (
    <header
      className="aspect-square bg-cover pt-[6.4%] text-center uppercase text-card-foreground"
      style={{
        backgroundImage: `linear-gradient(transparent 89%, var(--color-panel)), url(${import.meta.env.BASE_URL}zonda/scenes/home.webp)`,
      }}
    >
      <h1 className="text-[min(19.23vw,75px)] leading-none">Zonda</h1>
      <p className="mt-0.5 text-sm font-bold text-[#61371f]">Regicide · 1–4 players</p>
    </header>
  );
}
