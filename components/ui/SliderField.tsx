"use client";

import { useId } from "react";
import RangeInput from "@/components/ui/RangeInput";

type SliderFieldProps = {
  label: string;
  value: number;
  valueText: string;
  onChange: (value: number) => void;
};

const SliderField = ({ label, value, valueText, onChange }: SliderFieldProps) => {
  const labelId = useId();

  return (
    <div className="slider-field">
      <div className="slider-field-label">
        <span id={labelId}>{label}</span>
        <span aria-hidden="true">{valueText}</span>
      </div>
      <RangeInput
        value={value}
        valueText={valueText}
        labelledBy={labelId}
        onChange={onChange}
      />
    </div>
  );
};

export default SliderField;
