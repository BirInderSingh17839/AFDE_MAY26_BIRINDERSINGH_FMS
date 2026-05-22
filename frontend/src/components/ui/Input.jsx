import React, { forwardRef } from "react";

export const Input = forwardRef(function Input(
  { label, hint, error, suffix, className = "", ...rest },
  ref,
) {
  return (
    <div className="field">
      {label && <label className="field-label" htmlFor={rest.id}>{label}</label>}
      <div className="input-wrap">
        <input ref={ref} className={`input ${className}`} {...rest} />
        {suffix && <button type="button" className="input-suffix" tabIndex={-1}>{suffix}</button>}
      </div>
      {error ? <div className="field-error">{error}</div> : hint ? <div className="field-hint">{hint}</div> : null}
    </div>
  );
});

export const Select = forwardRef(function Select(
  { label, hint, error, children, className = "", ...rest },
  ref,
) {
  return (
    <div className="field">
      {label && <label className="field-label" htmlFor={rest.id}>{label}</label>}
      <select ref={ref} className={`select ${className}`} {...rest}>{children}</select>
      {error ? <div className="field-error">{error}</div> : hint ? <div className="field-hint">{hint}</div> : null}
    </div>
  );
});

export const Textarea = forwardRef(function Textarea(
  { label, hint, error, className = "", ...rest },
  ref,
) {
  return (
    <div className="field">
      {label && <label className="field-label" htmlFor={rest.id}>{label}</label>}
      <textarea ref={ref} className={`textarea ${className}`} {...rest} />
      {error ? <div className="field-error">{error}</div> : hint ? <div className="field-hint">{hint}</div> : null}
    </div>
  );
});
