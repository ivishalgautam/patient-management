import { cn } from "@/lib/utils";
import { Heading } from "@/components/ui/heading";

// Page body under the header (BW Task's PageContainer): optional title,
// description and header action, then the content on the app canvas.
// scrollable=false lets full-height content (kanban) manage its own scroll.
// plain: the page lays out its own cards; otherwise content sits in one card.
export default function PageContainer({
  children,
  scrollable = true,
  plain = false,
  pageTitle,
  pageDescription,
  pageHeaderAction,
  className,
}) {
  const header =
    pageTitle || pageHeaderAction ? (
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        {pageTitle ? <Heading title={pageTitle} description={pageDescription} /> : <span />}
        {pageHeaderAction ? <div className="flex flex-wrap items-center gap-2">{pageHeaderAction}</div> : null}
      </div>
    ) : null;

  return (
    <div
      className={cn(
        "flex flex-1 flex-col p-4 md:px-6",
        !scrollable && "h-full min-h-0 overflow-hidden",
        className,
      )}
    >
      {header}
      <div
        className={cn(
          !scrollable && "flex min-h-0 flex-1 flex-col",
          !plain && "bg-card rounded-2xl border p-4 shadow-xs md:p-6",
        )}
      >
        {children}
      </div>
    </div>
  );
}
