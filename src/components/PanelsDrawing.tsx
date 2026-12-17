import type { Token } from "solver-math/tokens";
import TokenView from "./TokenView";

interface PanelsDrawingProps {
  left: Token[];
  right: Token[];
  variable: string;
}

function Panel({ tokens, variable }: { tokens: Token[]; variable: string }) {
  return (
    <div class="panels__panel">
      {tokens.length === 0 ? (
        <span class="drawing__zero">0</span>
      ) : (
        tokens.map((token, i) => (
          <TokenView key={i} token={token} variable={variable} />
        ))
      )}
    </div>
  );
}

export default function PanelsDrawing({
  left,
  right,
  variable,
}: PanelsDrawingProps) {
  return (
    <div class="panels">
      <Panel tokens={left} variable={variable} />
      <span class="panels__equals">=</span>
      <Panel tokens={right} variable={variable} />
    </div>
  );
}
