import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, Pencil, Trash2, ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";
import RatingStars from "./RatingStars";
import Badge, { ratingVariant, ratingLabel } from "./Badge";
import EmptyState from "./EmptyState";

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const COLUMNS = [
  { key: "feedback_id", label: "ID", sortable: true, width: 70 },
  { key: "participant_name", label: "Participant", sortable: true },
  { key: "program_name", label: "Program / Event", sortable: true },
  { key: "rating", label: "Rating", sortable: true, width: 200 },
  { key: "submitted_at", label: "Submitted", sortable: true, width: 170 },
  { key: "actions", label: "", sortable: false, width: 130 },
];

function SortIndicator({ active, direction }) {
  if (!active) return <ArrowUpDown size={12} className="sort-indicator" />;
  return direction === "asc"
    ? <ArrowUp size={12} className="sort-indicator" />
    : <ArrowDown size={12} className="sort-indicator" />;
}

function FeedbackTable({ feedback, onDelete, isAdmin = false, pageSize: initialPageSize = 10 }) {
  const [sortKey, setSortKey] = useState("submitted_at");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const sorted = useMemo(() => {
    const arr = [...(feedback || [])];
    arr.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (av === bv) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      const cmp = av < bv ? -1 : 1;
      return sortDir === "asc" ? cmp : -cmp;
    });
    return arr;
  }, [feedback, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const pageItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, page, pageSize]);

  // Reset to page 1 when the underlying list shrinks below current page
  React.useEffect(() => {
    if (page > totalPages) setPage(1);
  }, [page, totalPages]);

  const onSort = (key) => {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  if (!feedback || feedback.length === 0) {
    return (
      <EmptyState
        title="No feedback yet"
        message="There are no feedback records to display."
      />
    );
  }

  return (
    <>
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              {COLUMNS.map((c) => (
                <th
                  key={c.key}
                  className={c.sortable ? "sortable" : ""}
                  style={c.width ? { width: c.width } : undefined}
                  onClick={c.sortable ? () => onSort(c.key) : undefined}
                >
                  {c.label}
                  {c.sortable && (
                    <SortIndicator active={sortKey === c.key} direction={sortDir} />
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageItems.map((f) => (
              <tr key={f.feedback_id}>
                <td>
                  <span className="cell-muted">#{f.feedback_id}</span>
                </td>
                <td>
                  <div className="cell-strong">{f.participant_name}</div>
                </td>
                <td>{f.program_name}</td>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <RatingStars value={f.rating} />
                    <Badge variant={ratingVariant(f.rating)}>{ratingLabel(f.rating)}</Badge>
                  </div>
                </td>
                <td>
                  <span className="cell-muted">{formatDate(f.submitted_at)}</span>
                </td>
                <td>
                  <div className="row-actions">
                    <Link
                      to={`/feedback/${f.feedback_id}`}
                      className="btn-icon"
                      title="View"
                    >
                      <Eye size={16} />
                    </Link>
                    {isAdmin && (
                      <Link
                        to={`/feedback/${f.feedback_id}/edit`}
                        className="btn-icon"
                        title="Edit"
                      >
                        <Pencil size={16} />
                      </Link>
                    )}
                    {isAdmin && onDelete && (
                      <button
                        className="btn-icon danger"
                        title="Delete"
                        onClick={() => onDelete(f)}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <div>
          Showing <strong>{(page - 1) * pageSize + 1}</strong>–
          <strong>{Math.min(page * pageSize, sorted.length)}</strong> of{" "}
          <strong>{sorted.length}</strong>
        </div>
        <div className="pagination-controls">
          <label className="text-muted" style={{ fontSize: 12 }}>
            Rows:&nbsp;
            <select
              className="page-size-select"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </label>
          <button
            className="btn btn-secondary btn-sm"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Prev
          </button>
          <span style={{ minWidth: 80, textAlign: "center" }}>
            Page <strong>{page}</strong> / {totalPages}
          </span>
          <button
            className="btn btn-secondary btn-sm"
            disabled={page === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </button>
        </div>
      </div>
    </>
  );
}

export default FeedbackTable;
