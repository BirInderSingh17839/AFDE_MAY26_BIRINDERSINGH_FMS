import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Send, Star } from "lucide-react";

import { feedbackService } from "../services/feedbackService";
import { useToast } from "../contexts/ToastContext";
import { Card, CardHeader, CardBody } from "../components/ui/Card";
import { Input, Textarea } from "../components/ui/Input";
import Button from "../components/ui/Button";

const LABELS = ["—", "Poor", "Fair", "Good", "Very Good", "Excellent"];

export default function SubmitFeedback() {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ participant_name: "", program_name: "", rating: 0, comments: "" });
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});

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
      const created = await feedbackService.create({
        ...form,
        rating: Number(form.rating),
        comments: form.comments?.trim() || null,
      });
      toast.success(`Review #${created.feedback_id} added`);
      navigate(`/feedback/${created.feedback_id}`);
    } catch (err) {
      toast.error("Failed to create review");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="ph">
        <div>
          <h2>New Review</h2>
          <p>Capture feedback for a participant in a few seconds.</p>
        </div>
        <div className="ph-actions">
          <Link to="/feedback" className="btn btn-secondary"><ArrowLeft size={14} /> Back</Link>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <Card>
          <CardHeader title="Review details" subtitle="All fields except comments are required." />
          <CardBody>
            <form onSubmit={submit} className="stack" style={{ gap: 16, maxWidth: 620 }}>
              <Input
                label="Participant name"
                placeholder="e.g. Rahul Sharma"
                value={form.participant_name}
                onChange={onChange("participant_name")}
                error={errors.participant_name}
              />
              <Input
                label="Program / event"
                placeholder="e.g. Full Stack Development Workshop"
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
                        transition: "transform 0.15s, background 0.15s",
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

              <Textarea
                label="Comments"
                placeholder="What did the participant think? (optional)"
                rows={5}
                value={form.comments}
                onChange={onChange("comments")}
                hint="Up to 2000 characters."
              />

              <div className="row" style={{ gap: 10, justifyContent: "flex-end" }}>
                <Link to="/feedback" className="btn btn-ghost">Cancel</Link>
                <Button type="submit" variant="primary" loading={busy}>
                  <Send size={14} /> Submit review
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </motion.div>
    </>
  );
}
