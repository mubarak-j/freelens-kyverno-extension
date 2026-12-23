import styles from "./policy-state.module.scss";

import type { ClassicPolicyState } from "../api/classic-policy";
import type { ImagePolicyState } from "../api/image-policy";
import type { ResultState } from "../api/policy-report";

// The token of each state, as DESIGN.md records it. The word carries the meaning without the color.
const markClassNames: Record<ClassicPolicyState | ResultState, string> = {
  Ready: styles.ready,
  "Not ready": styles.notReady,
  "Not enforced": styles.notEnforced,
  Unknown: styles.unknown,
  Pass: styles.ready,
  Fail: styles.notReady,
  Warn: styles.warn,
  Error: styles.notReady,
  Skip: styles.notEnforced,
};

export function PolicyState({ state }: { state: ClassicPolicyState | ImagePolicyState | ResultState }) {
  return (
    <span className={styles.state} data-testid="policy-state">
      <span className={`${styles.mark} ${markClassNames[state]}`} aria-hidden="true" />
      <span>{state}</span>
    </span>
  );
}
