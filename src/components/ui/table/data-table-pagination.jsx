"use client";
import { ChevronLeftIcon, ChevronRightIcon, DoubleArrowLeftIcon, DoubleArrowRightIcon } from "@radix-ui/react-icons";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

// Pagination bar ported from BW Task's DataTablePagination. Unlike the
// original it needs no table instance: pass a 1-based page, the page size,
// the total, and the two change handlers.
export default function DataTablePagination({
  page,
  pageSize,
  totalItems = 0,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 30, 40, 50],
}) {
  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize));
  const canPrevious = page > 1;
  const canNext = page < pageCount;

  return (
    <div className="bg-card border-border flex flex-col gap-3 rounded-2xl border p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:rounded-full sm:py-2">
      <div className="text-muted-foreground px-1 text-center text-sm sm:px-3 sm:text-start">
        {totalItems > 0 ? (
          <>
            Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, totalItems)} of {totalItems} entries
          </>
        ) : (
          "No entries found"
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 sm:justify-end sm:gap-6 lg:gap-8">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium whitespace-nowrap">Rows per page</p>
          <Select value={`${pageSize}`} onValueChange={(value) => onPageSizeChange(Number(value))}>
            <SelectTrigger className="h-8! w-17.5">
              <SelectValue placeholder={pageSize} />
            </SelectTrigger>
            <SelectContent side="top">
              {pageSizeOptions.map((size) => (
                <SelectItem key={size} value={`${size}`}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-center text-sm font-medium whitespace-nowrap">
          {totalItems > 0 ? `Page ${page} of ${pageCount}` : "No pages"}
        </div>

        <div className="flex items-center gap-2 pr-1 sm:pr-3">
          <Button aria-label="Go to first page" variant="outline" className="hidden h-8 w-8 p-0 lg:flex" onClick={() => onPageChange(1)} disabled={!canPrevious}>
            <DoubleArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button aria-label="Go to previous page" variant="outline" className="h-8 w-8 p-0" onClick={() => onPageChange(page - 1)} disabled={!canPrevious}>
            <ChevronLeftIcon className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button aria-label="Go to next page" variant="outline" className="h-8 w-8 p-0" onClick={() => onPageChange(page + 1)} disabled={!canNext}>
            <ChevronRightIcon className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button aria-label="Go to last page" variant="outline" className="hidden h-8 w-8 p-0 lg:flex" onClick={() => onPageChange(pageCount)} disabled={!canNext}>
            <DoubleArrowRightIcon className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
