import { renderToString, type KatexOptions } from "katex";
import "katex/dist/katex.css";
import type { ComponentProps } from "preact";

export interface KaTeXProps extends ComponentProps<"span"> {
  tex?: string;
  options?: KatexOptions;
}

export default function KateX({ tex = "", options, ...rest }: KaTeXProps) {
  const html = renderToString(tex, { throwOnError: false, ...options });
  return <span {...rest} dangerouslySetInnerHTML={{ __html: html }} />;
}
