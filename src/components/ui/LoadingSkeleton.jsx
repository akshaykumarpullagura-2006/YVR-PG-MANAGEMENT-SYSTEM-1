import React from "react";

export function SkeletonCard() {
  return (
    <div className="w-full bg-white rounded-2xl p-6 border border-slate-100 shadow-xs animate-pulse">
      <div className="h-4 w-1/3 bg-slate-200 rounded-md mb-4" />
      <div className="h-8 w-2/3 bg-slate-200 rounded-md mb-2" />
      <div className="h-3.5 w-1/2 bg-slate-200 rounded-md" />
    </div>
  );
}

export function SkeletonTableRow() {
  return (
    <tr className="animate-pulse border-b border-slate-100">
      <td className="p-4">
        <div className="h-4 bg-slate-200 rounded-md w-1/3" />
      </td>
      <td className="p-4">
        <div className="h-4 bg-slate-200 rounded-md w-1/2" />
      </td>
      <td className="p-4">
        <div className="h-4 bg-slate-200 rounded-md w-12" />
      </td>
      <td className="p-4">
        <div className="h-4 bg-slate-200 rounded-md w-16" />
      </td>
      <td className="p-4">
        <div className="h-4 bg-slate-200 rounded-md w-16" />
      </td>
      <td className="p-4 text-right">
        <div className="h-8 bg-slate-200 rounded-md w-12 ml-auto" />
      </td>
    </tr>
  );
}

export function SkeletonTable({ rows = 5 }) {
  return (
    <div className="w-full bg-white rounded-2xl shadow-xs border border-slate-100 overflow-hidden">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-100">
            <th className="p-4">
              <div className="h-4 bg-slate-200 rounded-md w-24" />
            </th>
            <th className="p-4">
              <div className="h-4 bg-slate-200 rounded-md w-32" />
            </th>
            <th className="p-4">
              <div className="h-4 bg-slate-200 rounded-md w-16" />
            </th>
            <th className="p-4">
              <div className="h-4 bg-slate-200 rounded-md w-20" />
            </th>
            <th className="p-4">
              <div className="h-4 bg-slate-200 rounded-md w-16" />
            </th>
            <th className="p-4 text-right">
              <div className="h-4 bg-slate-200 rounded-md w-12 ml-auto" />
            </th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <SkeletonTableRow key={i} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
