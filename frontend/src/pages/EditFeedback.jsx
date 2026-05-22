import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Save, Star } from "lucide-react";

import { feedbackService } from "../services/feedbackService";
import { useToast } from "../contexts/ToastContext";
import { Card, CardHeader, CardBody } from "../components/ui/Card";
import { Input, Textarea } from "../components/ui/Input";
import Button from "../components/ui/Button";
import Skeleton from "../components/ui/Skeleton";

const LABELS = ["—", "Poor", "Fair", "Good", "Very Good", "Excellent"];

export default function EditFeedback() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await feedbackService.getById(id);
        setForm({
          participant_name: data.participant_name,
          program_name: data.program_name,
          rating: data.rating,
          comments: data.comments || "",
        });
      } catch (err) {
        setLoadError(err?.response?.status === 404 ? "Review not found." : "Failed to load review.");
      }
    })();
  }, [id]);

  const onChange = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e = {};
    if (!form.participant_name.trim()) e.participant_name = "Required";
    if (!form.program_name.trim())     e.program_name     = "Required";
    if (form.rating < 1 || form.rating > 5) e.rating       = "Pick a rating from 1 to 5";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      await feedbackService.update(id, { ...form, rating: Number(form.rating), comments: form.comments?.trim() || null });
      toast.success("Review updated");
      navigate(`/feedback/${id}`);
    } catch {
      toast.error("Failed to update review");
    } finally {
      setBusy(false);
    }
  };

  if (loadError) {
    return (
      <Card><div className="card-pad"><p style={{ color: "var(--danger)" }}>{loadError}</p></div></Card>
    );
  }

  if (!form) {
    return (
      <div className="stack">
        <Skeleton height={20} width="30%" />
        <Skeleton height={300} radius={16} />
      </div>
    );
  }

  return (
    <>
      <div className="ph">
        <div>
          <h2>Edit Review #{id}</h2>
          <p>Update participant feedback details.</p>
        </div>
        <div className="ph-actions">
          <Link to={`/feedback/${id}`} className="btn btn-secondary"><ArrowLeft size={14} /> Back</Link>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <Card>
          <CardHeader title="Edit details" />
          <CardBody>
            <form onSubmit={submit} className="stack" style={{ gap: 16, maxWidth: 620 }}>
              <Input
                label="Participant name"
                value={form.participant_name}
                onChange={onChange("participant_name")}
                error={errors.participant_name}
              />
              <Input
                label="Program / event"
                value={form.program_name}
                onChange={onChange("program_name")}
                error={errors.program_name}
              />
              <div className="field">
                <label className="field-label">Rating</label>
                <div className="row" style={{ gap: 8 }}>
                  {[1, 2, 3, 4, 5].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, rating: r }))}
                      style={{
                        width: 42, height: 42, borderRadius: 12,
                        background: r <= form.rating ? "linear-gradient(135deg, #ffba56, #ff5f96)" : "var(--bg-muted)",
                        border: "1px solid var(--border-subtle)",
                        color: r <= form.rating ? "white" : "var(--text-tertiary)",
                        display: "grid", placeItems: "center",
                      }}
                    >
                      <Star size={18} fill={r <= form.rating ? "currentColor" : "transparent"} />
                    </button>
                  ))}
                  <span className="muted text-sm" style={{ marginLeft: 8 }}>
                    {form.rating > 0 ? `${form.rating} / 5 — ${LABELS[form.rating]}` : "Pick a rating"}
                  </span>
                </div>
                {errors.rating && <div className="field-error" style={{ marginTop: 6 }}>{errors.rating}</div>}
              </div>
              <Textarea label="Comments" rows={5} value={form.comments} onChange={onChange("comments")} />

              <div className="row" style={{ gap: 10, justifyContent: "flex-end" }}>
                <Link to={`/feedback/${id}`} className="btn btn-ghost">Cancel</Link>
                <Button type="submit" variant="primary" loading={busy}>
                  <Save size={14} /> Save changes
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </motion.div>
    </>
  );
}
