"use client";
import MultipleSelector from "@/components/ui/multiselect";
import { Skeleton } from "@/components/ui/skeleton";

// Multi-select with removable chips (BW Task's CustomMultiSelect). Options
// and value are [{ value, label }].
export default function CustomMultiSelect({
  value,
  onChange,
  options,
  className,
  placeholder = "Select options",
  async = false,
  isLoading = false,
  isError = false,
  error = null,
  maxSelected,
  emptyActions = null,
  ...props
}) {
  if (async && isLoading) return <Skeleton className="h-10" />;
  if (isError)
    return <p className="text-destructive text-sm">{error?.response?.data?.message ?? error?.message ?? "Couldn't load the options."}</p>;

  return (
    <MultipleSelector
      options={options}
      defaultOptions={[]}
      commandProps={{ label: placeholder }}
      value={value}
      placeholder={placeholder}
      hideClearAllButton
      hidePlaceholderWhenSelected
      emptyIndicator={
        <div className="space-y-2">
          <p className="text-center text-sm">No results found</p>
          {emptyActions}
        </div>
      }
      onChange={onChange}
      className={className}
      maxSelected={maxSelected}
      {...props}
    />
  );
}
