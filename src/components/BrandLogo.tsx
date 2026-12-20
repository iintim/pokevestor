type BrandLogoProps = {
  size?: "sm" | "lg";
  className?: string;
};

export function BrandLogo({ size = "sm", className = "" }: BrandLogoProps) {
  return (
    <span
      className={`brand-logo brand-logo--${size} brand-font ${className}`.trim()}
      aria-label="PokeVestor"
    >
      <span className="brand-logo__poke">Poke</span>
      <span className="brand-logo__vestor">Vestor</span>
    </span>
  );
}
