import { fractionText } from "solver-math/format";
import type { Token } from "solver-math/tokens";

interface TokenViewProps {
  token: Token;
  variable: string;
}

const MINUS = "−";

function Shape({
  token,
  variable,
  ghost,
}: TokenViewProps & { ghost: boolean }) {
  const look = ghost ? "ghost" : token.negative ? "negative" : "normal";
  if (token.kind === "var") {
    return (
      <svg
        class={`token__svg token__svg--${look}`}
        width="40"
        height="40"
        viewBox="0 0 40 40"
        aria-hidden="true"
      >
        <rect class="token__box" x="2" y="2" width="36" height="36" rx="7" />
        {!ghost && (
          <text class="token__text" x="20" y="21">
            {token.negative ? MINUS + variable : variable}
          </text>
        )}
      </svg>
    );
  }
  return (
    <svg
      class={`token__svg token__svg--${look}`}
      width="24"
      height="24"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle class="token__weight" cx="12" cy="12" r="10" />
      {!ghost && token.negative && (
        <text class="token__text" x="12" y="12.5">
          {MINUS}
        </text>
      )}
    </svg>
  );
}

export default function TokenView({ token, variable }: TokenViewProps) {
  const partial = token.fill.n !== token.fill.d;
  return (
    <span class={`token token--${token.kind}`}>
      <span class="token__row">
        <span class="token__shape">
          {partial && <Shape token={token} variable={variable} ghost />}
          <span
            class="token__clip"
            style={{ width: `${(100 * token.fill.n) / token.fill.d}%` }}
          >
            <Shape token={token} variable={variable} ghost={false} />
          </span>
        </span>
        {token.badge !== null && <span class="token__badge">{token.badge}</span>}
      </span>
      {partial && <span class="token__caption">{fractionText(token.fill)}</span>}
    </span>
  );
}
