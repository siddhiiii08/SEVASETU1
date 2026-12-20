import React from "react";

export interface Column<T> {
  key: string;
  header: string;
  align?: "left" | "right";
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  emptyTitle?: string;
  emptyMessage?: string;
  emptyAction?: React.ReactNode;
  loading?: boolean;
  rowHighlight?: (row: T) => string;
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  emptyTitle = "No records found",
  emptyMessage = "Try adjusting your filters or adding a new entry.",
  emptyAction,
  loading = false,
  rowHighlight,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-[#E5DEC9] p-6 space-y-3" aria-busy="true">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-10 bg-[#F4EFE4] rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-[#E5DEC9] px-6 py-12 text-center">
        <p className="text-lg font-semibold text-[#1F2A33]">{emptyTitle}</p>
        <p className="text-sm text-[#52606D] mt-1 max-w-md mx-auto">{emptyMessage}</p>
        {emptyAction && <div className="mt-5 flex justify-center">{emptyAction}</div>}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-[#E5DEC9] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#FBF7F0] border-b border-[#E5DEC9]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-3.5 text-xs font-semibold text-[#52606D] whitespace-nowrap ${
                    col.align === "right" ? "text-right" : "text-left"
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE9D8]">
            {data.map((row) => {
              const customRowClass = rowHighlight ? rowHighlight(row) : "";
              return (
                <tr
                  key={keyExtractor(row)}
                  className={`hover:bg-[#FBF7F0]/70 transition-colors ${customRowClass}`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3.5 text-sm text-[#1F2A33] align-middle ${
                        col.align === "right" ? "text-right tabular-nums" : "text-left"
                      }`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
