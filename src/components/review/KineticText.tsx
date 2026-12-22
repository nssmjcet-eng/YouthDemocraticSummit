interface KineticTextProps {
  children: string;
  className?: string;
  as?: "h1" | "h2" | "h3" | "span" | "p";
}
export function KineticText({ children, className = "", as: Tag = "span" }: KineticTextProps) {
  return <Tag className={`kinetic-type ${className}`}>{children}</Tag>;
}
