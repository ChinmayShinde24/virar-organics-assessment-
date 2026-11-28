const PlaceholderPage = ({ title, description }) => {
  return (
    <div className="auth-shell flex min-h-[calc(100dvh-4rem)] items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-[28px] font-bold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-2 text-[15px] text-muted-foreground">{description}</p>
      </div>
    </div>
  );
};

export default PlaceholderPage;
