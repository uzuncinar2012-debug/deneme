export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="rounded-[22px] border border-dashed border-border bg-card/60 px-6 py-14 text-center">
      {Icon && (
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-secondary text-primary">
          <Icon className="h-5 w-5" />
        </span>
      )}
      <h3 className="mt-4 font-display text-[17px]">{title}</h3>
      {description && <p className="mx-auto mt-1.5 max-w-md text-[13px] text-muted-foreground">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}