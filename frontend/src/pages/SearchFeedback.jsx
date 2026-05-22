import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search as SearchIcon, X, Filter, Eye } from "lucide-react";

import { feedbackService } from "../services/feedbackService";
import { useAuth } from "../contexts/AuthContext";
import { Card, CardBody } from "../components/ui/Card";
import { Input, Select } from "../components/ui/Input";
import Stars, { ratingTone, ratingLabel } from "../components/ui/Stars";
import Pill from "../components/ui/Pill";
import Empty from "../components/ui/Empty";
import Skeleton from "../components/ui/Skeleton";
import Button from "../components/ui/Button";

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function SearchFeedback() {
  const { isAdmin } = useAuth();
  const [keyword, setKeyword] = useState("");
  const [rating, setRating] = useState("");
  const [programName, setProgramName] = useState("");
  const [results, setResults] = useState([]);
  const [allPrograms, setAllPrograms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  // Prefetch programs to fill the dropdown
  useEffect(() => {
    feedbackService.getAll().then((all) => {
      setAllPrograms(Array.from(new Set(all.map((f) => f.program_name))).sort());
    }).catch(() => {});
  }, []);

  const search = useCallback(async () => {
    setLoading(true); setSearched(true);
    try {
      const data = await feedbackService.search({
        keyword: keyword || undefined,
        rating: rating ? Number(rating) : undefined,
        programName: programName || undefined,
      });
      setResults(data);
    } finally {
      setLoading(false);
    }
  }, [keyword, rating, programName]);

  const reset = () => {
    setKeyword(""); setRating(""); setProgramName("");
    setResults([]); setSearched(false);
  };

  const activeFilters = useMemo(() => {
    const list = [];
    if (keyword) list.push({ key: "keyword", label: `Keyword: ${keyword}`, clear: () => setKeyword("") });
    if (rating) list.push({ key: "rating", label: `${rating}★`, clear: () => setRating("") });
    if (programName) list.push({ key: "program", label: programName, clear: () => setProgramName("") });
    return list;
  }, [keyword, rating, programName]);

  return (
    <>
      <div className="ph">
        <div>
          <h2>Search Reviews</h2>
          <p>Find feedback by keyword, rating, or program.</p>
        </div>
        <div className="ph-actions">
          <button className="btn btn-secondary" onClick={reset}><X size={14} /> Reset</button>
        </div>
      </div>

      <Card style={{ marginBottom: 18 }}>
        <CardBody>
          <form
            onSubmit={(e) => { e.preventDefault(); search(); }}
            style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr auto", gap: 12, alignItems: "end" }}
          >
            <Input
              label="Keyword"
              placeholder="Search in name, program, comments"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            <Select label="Rating" value={rating} onChange={(e) => setRating(e.target.value)}>
              <option value="">Any rating</option>
              {[1, 2, 3, 4, 5].map((r) => <option key={r} value={r}>{r}★</option>)}
            </Select>
            <Select label="Program" value={programName} onChange={(e) => setProgramName(e.target.value)}>
              <option value="">Any program</option>
              {allPrograms.map((p) => <option key={p} value={p}>{p}</option>)}
            </Select>
            <Button type="submit" variant="primary" loading={loading}>
              <SearchIcon size={14} /> Search
            </Button>
          </form>

          {activeFilters.length > 0 && (
            <div className="row wrap" style={{ gap: 6, marginTop: 12 }}>
              <span className="muted text-tiny" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <Filter size={11} /> Active filters:
              </span>
              {activeFilters.map((f) => (
                <button key={f.key} className="pill brand" onClick={f.clear} style={{ border: 0, cursor: "pointer" }}>
                  {f.label} <X size={11} />
                </button>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Results */}
      {loading ? (
        <div className="stack">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} height={64} radius={12} />)}
        </div>
      ) : !searched ? (
        <Card><Empty icon={SearchIcon} title="Start searching" message="Pick a keyword, rating, or program above to begin." /></Card>
      ) : results.length === 0 ? (
        <Card><Empty title="No matches" message="Try broadening your filters." /></Card>
      ) : (
        <Card>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Participant</th>
                  <th>Program</th>
                  <th>Rating</th>
                  <th>Submitted</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {results.map((f) => (
                  <tr key={f.feedback_id}>
                    <td><span className="strong">{f.participant_name}</span></td>
                    <td>{f.program_name}</td>
                    <td>
                      <div className="row" style={{ gap: 6 }}>
                        <Stars value={f.rating} size={12} />
                        <Pill tone={ratingTone(f.rating)}>{f.rating} · {ratingLabel(f.rating)}</Pill>
                      </div>
                    </td>
                    <td className="muted">{formatDate(f.submitted_at)}</td>
                    <td style={{ textAlign: "right" }}>
                      <Link to={`/feedback/${f.feedback_id}`} className="btn btn-ghost btn-sm">
                        <Eye size={12} /> View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
