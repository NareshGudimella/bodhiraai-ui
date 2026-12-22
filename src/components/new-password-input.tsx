"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { PasswordInput } from "@/components/auth/auth-fields";
import { RevealInput } from "@/components/reveal-input";
import { PASSWORD_RE, newPasswordProps } from "@/lib/input-limits";

/**
 * A new-password field: 6 or more characters (2026-12-22: simple passwords, no checklist of
 * letter, digit and symbol rules), with an eye button to see what was typed. Submit is blocked
 * until it is long enough; an empty optional field passes. `auth` uses the sign-in pages' input.
 * not in legacy
 */
export function NewPasswordInput({ auth, ...props }: Omit<ComponentProps<"input">, "type"> & { auth?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const short = value !== "" && !PASSWORD_RE.test(value);
  const blocked = (value !== "" || !!props.required) && !PASSWORD_RE.test(value);

  useEffect(() => {
    ref.current?.setCustomValidity(blocked ? "Use 6 or more characters." : "");
  }, [blocked]);

  // React resets the fields after a form action; follow it.
  useEffect(() => {
    const form = ref.current?.form;
    const sync = () => setTimeout(() => setValue(ref.current?.value ?? ""));
    form?.addEventListener("reset", sync);
    return () => form?.removeEventListener("reset", sync);
  }, []);

  const shared = {
    ...newPasswordProps(),
    ...props,
    ref,
    // The value comes from onInput: after a form reset React skips onChange when the same text
    // is pasted or autofilled again (its value tracker still holds it), which left the field
    // marked invalid. The native input event always fires. (2026-12-05)
    onInput: (e: React.InputEvent<HTMLInputElement>) => {
      setValue(e.currentTarget.value);
      props.onInput?.(e);
    },
  };
  return (
    <>
      {auth ? <PasswordInput {...shared} id={props.id ?? ""} /> : <RevealInput {...shared} className={props.className} />}
      {short && <p className="mt-1.5 text-xs text-ink-3">At least 6 characters ({value.length} so far)</p>}
    </>
  );
}
