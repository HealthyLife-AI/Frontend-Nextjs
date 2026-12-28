"use client";

import { useRef, type FormHTMLAttributes } from "react";

type FormProps = Omit<FormHTMLAttributes<HTMLFormElement>, "onSubmit" | "action"> & { onSubmit: () => void };

/**
 * The form of a page that needs no session. On a slow connection it is on the
 * screen seconds before the page's scripts (6 s on weak 3G). A plain `<form>`
 * pressed in that time is sent by the browser itself, as a GET: the password
 * lands in the address, the history and the request logs.
 *
 * With a function as `action` there is nowhere to send it, and React keeps the
 * press until the page is ready. It then goes through `onSubmit` like any
 * other, with what the fields hold by then (TextField passes on early text).
 */
export function Form({ onSubmit, ...props }: FormProps) {
  const form = useRef<HTMLFormElement>(null);
  const early = useRef<ReturnType<typeof setTimeout>>(undefined);

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      // Only a press from before gets here. React hands over each one; pressed five times is still sent once.
      action={() => {
        clearTimeout(early.current);
        early.current = setTimeout(() => form.current?.requestSubmit());
      }}
      // React empties a form after its action. What was typed stays.
      onReset={(event) => event.preventDefault()}
      {...props}
    />
  );
}
