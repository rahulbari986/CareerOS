import React from "react";

export const INVALID_FIELD_CLASS =
  "border-[#D77B58] focus-visible:ring-[#D77B58]";

export function FieldError({
  id,
  message,
}: {
  id: string;
  message?: string | null;
}) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="text-xs font-medium text-[#A54F30] dark:text-[#F09D7D] pt-0.5"
    >
      {message}
    </p>
  );
}
