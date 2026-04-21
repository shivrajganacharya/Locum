'use client';

export default function DynamicForm({ fields, values, onChange }) {
  if (!fields || fields.length === 0) return null;

  const handleChange = (key, value) => {
    onChange({ ...values, [key]: value });
  };

  return (
    <div>
      {fields.map((field) => (
        <div className="form-group" key={field.key}>
          <label className="form-label">
            {field.label} {field.required && <span style={{ color: 'var(--danger)' }}>*</span>}
          </label>
          {field.type === 'select' ? (
            <select
              value={values[field.key] || ''}
              onChange={(e) => handleChange(field.key, e.target.value)}
              required={field.required}
            >
              <option value="">Select {field.label}</option>
              {field.options?.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          ) : field.type === 'textarea' ? (
            <textarea
              value={values[field.key] || ''}
              onChange={(e) => handleChange(field.key, e.target.value)}
              placeholder={`Enter ${field.label.toLowerCase()}`}
              rows={3}
              required={field.required}
            />
          ) : (
            <input
              type={field.type || 'text'}
              value={values[field.key] || ''}
              onChange={(e) => handleChange(field.key, e.target.value)}
              placeholder={`Enter ${field.label.toLowerCase()}`}
              required={field.required}
            />
          )}
        </div>
      ))}
    </div>
  );
}
