export type RewardState =
  | "hidden"
  | "active"
  | "checking"
  | "preparing"
  | "waiting"
  | "enable"
  | "recover"
  | "ready"
  | "loading"
  | "retry";

export function rewardState(s: {
  configured: boolean;
  adFree: boolean;
  storageReady: boolean;
  storageError: boolean;
  preparing: boolean;
  changing: boolean;
  ready: boolean;
  rewardReady: boolean;
  rewardLoading: boolean;
  retryAt: number;
  now: number;
}): RewardState {
  if (!s.configured) return "hidden";
  if (s.adFree) return "active";
  if (!s.storageReady && !s.storageError) return "checking";
  if (s.preparing || s.changing) return "preparing";
  if (s.retryAt > s.now) return "waiting";
  if (!s.ready) return "enable";
  if (s.storageError) return "recover";
  if (s.rewardReady) return "ready";
  if (s.rewardLoading) return "loading";
  return "retry";
}
