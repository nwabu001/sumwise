import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { Renderer } from "@openuidev/react-lang";
import { library } from "@/lib/library";
import { EXAMPLES } from "@/lib/examples";

describe("every sample screen renders", () => {
  it.each(EXAMPLES.map((e) => [e.id, e.program]))("%s", (_id, program) => {
    const html = renderToString(<Renderer response={program} library={library} isStreaming={false} />);
    expect(html).toContain('class="screen"');
    expect(html).not.toContain("NaN");
    expect(html).not.toContain("undefined");
  });

  it("renders a half-streamed program without crashing", () => {
    const program = EXAMPLES.find((e) => e.id === "loans-car")!.program;
    const half = program.slice(0, Math.floor(program.length / 2));
    const html = renderToString(<Renderer response={half} library={library} isStreaming />);
    expect(html).toContain("Bank loan or dealer finance?");
  });

  it("shows the computed answer, not the model's", () => {
    const html = renderToString(<Renderer response={EXAMPLES.find((e) => e.id === "split-dinner")!.program} library={library} isStreaming={false} />);
    // (3000 + 2000 + 6000) * 1.1 = 12,100 for Ada; Tobi (3000 + 2000 + 2500) * 1.1 = 8,250
    expect(html).toContain("12,100");
    expect(html).toContain("8,250");
  });
});
