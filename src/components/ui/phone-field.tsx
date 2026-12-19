"use client";

import type {
  ChangeEvent,
  ClipboardEvent,
  InputHTMLAttributes,
} from "react";
import { useState } from "react";
import { Field } from "@/features/auth/components/field";
import {
  INDIAN_MOBILE_PLACEHOLDER,
  INDIAN_PHONE_MESSAGE,
  clampIndianMobileInput,
  isRejectedIndianMobilePaste,
  localIndianMobile,
} from "@/lib/indian-phone";

type PhoneFieldProps = {
  id: string;
  label: string;
  description?: string;
  error?: string[];
  required?: boolean;
} & Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "inputMode" | "maxLength"
>;

export function PhoneField({
  onChange,
  onPaste,
  value,
  defaultValue,
  placeholder = INDIAN_MOBILE_PLACEHOLDER,
  autoComplete = "tel",
  description = INDIAN_PHONE_MESSAGE,
  error,
  ...props
}: PhoneFieldProps) {
  const [pasteError, setPasteError] = useState<string[] | undefined>();

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const raw = event.target.value;
    if (/[^\d]/.test(raw)) {
      event.target.value = "";
      setPasteError([INDIAN_PHONE_MESSAGE]);
      onChange?.(event);
      return;
    }
    const next = clampIndianMobileInput(raw);
    if (raw !== next) {
      event.target.value = next;
    }
    setPasteError(undefined);
    onChange?.(event);
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text");
    if (isRejectedIndianMobilePaste(pasted)) {
      event.preventDefault();
      setPasteError([INDIAN_PHONE_MESSAGE]);
    }
    onPaste?.(event);
  }

  return (
    <Field
      {...props}
      type="tel"
      inputMode="numeric"
      autoComplete={autoComplete}
      placeholder={placeholder}
      description={description}
      error={error?.length ? error : pasteError}
      value={
        value === undefined ? undefined : clampIndianMobileInput(String(value))
      }
      defaultValue={
        defaultValue === undefined
          ? undefined
          : localIndianMobile(String(defaultValue))
      }
      onChange={handleChange}
      onPaste={handlePaste}
    />
  );
}
