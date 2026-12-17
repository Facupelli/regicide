import home from '../zonda/scenes/home.webp';

export function Wordmark() {
  return (
    <header
      className="aspect-square min-h-[150px] w-full bg-cover bg-position-[center_18%] pt-[min(6.4%,3dvh)] text-center uppercase text-card-foreground"
      style={{
        backgroundImage: `linear-gradient(transparent 89%, var(--color-panel)), url(${home})`,
      }}
    >
      <h1 className="text-[min(19.23vw,9dvh,75px)] leading-none">Zonda</h1>
      <p className="mt-0.5 text-sm font-bold text-[#61371f]">Regicide · 1–4 players</p>
    </header>
  );
}
