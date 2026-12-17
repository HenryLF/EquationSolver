import type { Token } from "solver-math/tokens";
import TokenView from "./TokenView";

interface ScaleDrawingProps {
  left: Token[];
  right: Token[];
  variable: string;
}

export default function ScaleDrawing({
  left,
  right,
  variable,
}: ScaleDrawingProps) {
  return (
    <div class="scale">
      <div class="scale__pans">
        {[left, right].map((tokens, side) => (
          <div key={side} class="scale__pan">
            {tokens.length === 0 ? (
              <span class="drawing__zero">0</span>
            ) : (
              tokens.map((token, i) => (
                <TokenView key={i} token={token} variable={variable} />
              ))
            )}
          </div>
        ))}
      </div>
      <div class="scale__beam" />
      <div class="scale__stand" />
    </div>
  );
}
