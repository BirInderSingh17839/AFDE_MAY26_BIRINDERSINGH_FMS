import React from "react";

/**
 * Generic skeleton placeholder.
 *
 *   <Skeleton height={20} width="60%" />
 *   <Skeleton.Card />
 *   <Skeleton.TableRow cols={6} />
 */
function Skeleton({ height = 16, width = "100%", style }) {
  return (
    <div
      className="skeleton"
      style={{ height, width, ...style }}
      aria-hidden="true"
    />
  );
}

Skeleton.Card = function SkeletonCard() {
  return (
    <div className="card">
      <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <Skeleton height={14} width="40%" />
        <Skeleton height={28} width="60%" />
        <Skeleton height={12} width="30%" />
      </div>
    </div>
  );
};

Skeleton.TableRow = function SkeletonTableRow({ cols = 6 }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i}>
          <Skeleton height={14} />
        </td>
      ))}
    </tr>
  );
};

export default Skeleton;
