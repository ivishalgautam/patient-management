export const Heading = ({ title, description }) => {
  return (
    <div>
      <h2 className="text-[2rem] leading-tight font-normal tracking-[-0.03em] text-balance">{title}</h2>
      {description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
    </div>
  );
};
