"use client";

import { useRef, useState } from "react";

/** A prompt to hand to a coding agent: a copy button, and the full text to read first. */
export default function CopyPrompt({ text }: { text: string }): JSX.Element {
  const [said, setSaid] = useState("");
  const box = useRef<HTMLDetailsElement>(null), pre = useRef<HTMLPreElement>(null);
  const copy = async (): Promise<void> => {
    try { await navigator.clipboard.writeText(text); setSaid("Copied"); }
    catch {
      if (box.current) box.current.open = true;
      if (pre.current) getSelection()?.selectAllChildren(pre.current);
      setSaid("Copying was blocked. The text is selected, so press Cmd or Ctrl + C.");
    }
  };
  return (
    <div className="prompt">
      <div className="tool"><button type="button" onClick={copy}>Copy the prompt</button><span role="status">{said}</span></div>
      <div className="faq"><details ref={box}><summary>Read it first</summary><pre ref={pre}>{text}</pre></details></div>
    </div>
  );
}
