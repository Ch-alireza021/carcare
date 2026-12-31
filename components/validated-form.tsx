"use client";

import { cloneElement, useEffect, useId, useRef, useState, type ComponentProps, type ReactElement, type SyntheticEvent } from "react";
import { flushSync } from "react-dom";
import { useFormatter, useTranslations } from "next-intl";

function isField(element: EventTarget | Element | null): element is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
  return element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement;
}

export function ValidatedForm({ onSubmit, className, ...props }: ComponentProps<"form">) {
  return <form {...props} className={["validated-form", className].filter(Boolean).join(" ")} noValidate
    onSubmit={(event) => {
      const form = event.currentTarget;
      let valid = false;
      flushSync(() => { valid = form.checkValidity(); });
      if (!valid) {
        event.preventDefault();
        const firstInvalid = Array.from(form.elements).filter(isField)
          .find((field) => field.willValidate && !field.validity.valid);
        firstInvalid?.focus();
        return;
      }
      onSubmit?.(event);
    }} />;
}

type FieldProps = {
  value?: string | number | readonly string[];
  onChange?: (event: SyntheticEvent) => void;
  onInvalid?: (event: SyntheticEvent) => void;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false" | "grammar" | "spelling";
};

export function ValidatedField({ children, error, customMessage }: {
  children: ReactElement<FieldProps>;
  error?: string;
  customMessage?: string;
}) {
  const t = useTranslations("formValidation");
  const format = useFormatter();
  const errorId = useId();
  const messageRef = useRef<HTMLSpanElement>(null);
  const [failure, setFailure] = useState<{ message: string; value: FieldProps["value"] }>();
  const message = error || (failure?.value === children.props.value ? failure?.message : undefined);

  useEffect(() => {
    const form = messageRef.current?.closest("form");
    const clear = () => setFailure(undefined);
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);

  function invalid(event: SyntheticEvent) {
    event.preventDefault();
    const field = event.target;
    if (!isField(field)) return;
    const { validity } = field;
    let message: string;
    if (validity.badInput) message = t("invalid");
    else if (validity.valueMissing) message = t("required");
    else if (validity.typeMismatch && field instanceof HTMLInputElement && field.type === "email") message = t("email");
    else if (validity.customError && customMessage) message = customMessage;
    else if (validity.tooShort && "minLength" in field) message = t("tooShort", { count: format.number(field.minLength) });
    else if (validity.tooLong && "maxLength" in field) message = t("tooLong", { count: format.number(field.maxLength) });
    else if (field instanceof HTMLInputElement && (validity.rangeUnderflow || validity.rangeOverflow)) {
      const limit = validity.rangeUnderflow ? field.min : field.max;
      message = t(validity.rangeUnderflow ? "minimum" : "maximum", {
        limit: Number.isFinite(Number(limit)) ? format.number(Number(limit)) : limit,
      });
    } else message = t("invalid");
    setFailure({ message, value: children.props.value });
  }

  return <>
    {cloneElement(children, {
      "aria-invalid": message ? true : children.props["aria-invalid"],
      "aria-describedby": [children.props["aria-describedby"], message && errorId].filter(Boolean).join(" ") || undefined,
      onInvalid: invalid,
      onChange: (event: SyntheticEvent) => {
        setFailure(undefined);
        children.props.onChange?.(event);
      },
    })}
    <span ref={messageRef} id={errorId} className="form-field-error" hidden={!message} aria-hidden="true">{message}</span>
  </>;
}
