import { CustomSelect } from "../shared/CustomSelect.tsx";
import type { ProjectFormValues } from "../../lib/project-admin.ts";
import type { ProjectField } from "./project-types.ts";

export function ProjectFormField({
  field,
  values,
  fieldErrors,
  updateField,
}: {
  field: ProjectField;
  values: ProjectFormValues;
  fieldErrors: Partial<Record<keyof ProjectFormValues, string>>;
  updateField: (name: string, value: string) => void;
}) {
  const [name, label, required] = field;
  const isStatus = name === "status";
  const isUrl = name === "repository_url" || name === "live_demo_url";
  const isMultiline = ["short_description", "key_features"].includes(name);
  const hintId = name === "key_features" ? `${name}-hint` : undefined;
  const describedBy =
    [fieldErrors[name] ? `${name}-error` : null, hintId]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div
      className={`grid min-w-0 content-start gap-[0.35rem] ${isMultiline ? "col-span-full" : ""}`}
      key={name}
    >
      <label className="font-mono text-[0.9rem]" htmlFor={name}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {isStatus ? (
        <CustomSelect
          id={name}
          accessibleLabel={label}
          value={values[name]}
          options={[
            { value: "", label: "Choose status" },
            { value: "planning", label: "Planning" },
            { value: "in_progress", label: "In progress" },
            { value: "completed", label: "Completed" },
          ]}
          onChange={(value) => updateField(name, value)}
          required
          invalid={Boolean(fieldErrors[name])}
          describedBy={fieldErrors[name] ? `${name}-error` : undefined}
        />
      ) : isMultiline ? (
        <textarea
          className="w-full min-h-24 resize-y rounded-[4px] border border-control-border bg-surface px-[0.7rem] py-[0.6rem] text-text [font:inherit] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
          id={name}
          name={name}
          value={values[name]}
          onChange={(event) => updateField(name, event.target.value)}
          rows={name === "short_description" ? 2 : 4}
          required={required}
          aria-invalid={Boolean(fieldErrors[name])}
          aria-describedby={describedBy}
        />
      ) : (
        <input
          className="w-full min-h-[44px] rounded-[4px] border border-control-border bg-surface px-[0.7rem] py-[0.6rem] text-text [font:inherit] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
          id={name}
          name={name}
          type={isUrl ? "url" : "text"}
          value={values[name]}
          onChange={(event) => updateField(name, event.target.value)}
          required={required}
          aria-invalid={Boolean(fieldErrors[name])}
          aria-describedby={fieldErrors[name] ? `${name}-error` : undefined}
        />
      )}
      {name === "key_features" && (
        <span className="admin-field-hint" id="key_features-hint">
          One feature per line. Each line appears as a bullet on the public page.
        </span>
      )}
      {fieldErrors[name] && (
        <span className="text-error text-[0.875rem]" id={`${name}-error`}>
          {fieldErrors[name]}
        </span>
      )}
    </div>
  );
}
