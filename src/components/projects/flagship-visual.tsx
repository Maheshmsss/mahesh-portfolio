import { ArrowDown, GitBranch, Lock, ShieldCheck } from "lucide-react";

/**
 * Blueprint-style diagram for the flagship project's homepage card. It mirrors
 * the architecture documented on the case-study page without claiming any
 * live/hosted service.
 */
export function FlagshipVisual() {
  return (
    <div className="flagship-visual" aria-hidden="true">
      <div className="fv-grid" />
      <div className="fv-top">
        <span className="fv-tag">
          <GitBranch size={13} />
          FLOW / CSA-01
        </span>
        <span className="fv-scope">
          <Lock size={12} />
          local Compose stack
        </span>
      </div>

      <div className="fv-diagram">
        <div className="fv-node fv-node--plain">
          <span className="fv-node-kicker">Request</span>
          <strong>Customer message</strong>
          <em>order · policy · ticket · refund</em>
        </div>

        <div className="fv-connector">
          <span />
          <ArrowDown size={13} />
          <small>deterministic router</small>
        </div>

        <div className="fv-branches">
          <div className="fv-node">
            <span className="fv-node-kicker">Order</span>
            <strong>Orders MCP</strong>
            <em>ownership-scoped tools</em>
          </div>
          <div className="fv-node fv-node--amber">
            <span className="fv-node-kicker">Policy</span>
            <strong>Hybrid RAG</strong>
            <em>exact-quote citations</em>
          </div>
          <div className="fv-node">
            <span className="fv-node-kicker">Resolution</span>
            <strong>Tickets MCP</strong>
            <em>durable workflow</em>
          </div>
        </div>

        <div className="fv-connector">
          <span />
          <ArrowDown size={13} />
          <small>schema-validated specialist output</small>
        </div>

        <div className="fv-node fv-node--mint">
          <span className="fv-node-kicker">Output</span>
          <strong>Verified answer or safe abstention</strong>
          <em>citation required · conflicts escalate to clarification</em>
        </div>
      </div>

      <div className="fv-footer">
        <span className="fv-footer-pill">
          <ShieldCheck size={13} />
          Refunds: deterministic math → supervisor approval → outbox
        </span>
      </div>
    </div>
  );
}
