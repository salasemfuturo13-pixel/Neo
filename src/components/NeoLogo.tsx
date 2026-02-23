import neoLogo from "@/assets/neo-logo.png";

interface NeoLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = {
  sm: "w-6 h-6",
  md: "w-8 h-8",
  lg: "w-12 h-12",
};

const NeoLogo = ({ size = "md", className = "" }: NeoLogoProps) => {
  return (
    <img
      src={neoLogo}
      alt="Neo"
      className={`${sizeMap[size]} rounded-full object-cover ${className}`}
    />
  );
};

export default NeoLogo;
