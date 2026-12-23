import styles from "./policy-state.module.scss";

import type { ClassicPolicyState } from "../api/classic-policy";
import type { ImagePolicyState } from "../api/image-policy";

// The token of each state, as DESIGN.md records it. The word carries the meaning without the color.
const markClassNames: Record<ClassicPolicyState, string> = {
  Ready: styles.ready,
  "Not ready": styles.notReady,
  "Not enforced": styles.notEnforced,
  Unknown: styles.unknown,
};

export function PolicyState({ state }: { state: ClassicPolicyState | ImagePolicyState }) {
  return (
    <span className={styles.state} data-testid="policy-state">
      <span className={`${styles.mark} ${markClassNames[state]}`} aria-hidden="true" />
      <span>{state}</span>
    </span>
  );
}
