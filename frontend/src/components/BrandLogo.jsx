const sizeClasses = {
  default: "h-auto w-full max-w-[280px] rounded-xl sm:max-w-[320px]",
  nav: "h-10 w-auto max-w-[160px] rounded-md sm:h-11 sm:max-w-[180px]",
};

const BrandLogo = ({ className = "", size = "default" }) => {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <img
        src="/virar-organics-logo.jpg"
        alt="Virar Organics — Goodness. Naturally."
        className={`object-contain ${sizeClasses[size] || sizeClasses.default}`}
      />
    </div>
  );
};

export default BrandLogo;
