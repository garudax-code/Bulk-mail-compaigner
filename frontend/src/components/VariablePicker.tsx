import React from 'react';
type Props = {
  columns: string[];
  onInsert: (variable: string) => void;
};

/** Click a column pill to insert `{{columnName}}` into the active field. */
export const VariablePicker = React.memo(function VariablePicker({ columns, onInsert }: Props) {
  if (columns.length === 0) return null;
  return (
    <div style={{ marginBottom: 10 }}>
      <small>Insert variable:</small>
      <div style={{ marginTop: 4 }}>
        {columns.map((c) => (
          <span key={c} className="variable-chip" onClick={() => onInsert(`{{${c}}}`)}>
            {`{{${c}}}`}
          </span>
        ))}
      </div>
    </div>
  );
}
)