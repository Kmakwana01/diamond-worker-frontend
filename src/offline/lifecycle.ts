export class QueryGeneration {
  private key = "";
  private generation = 0;
  select(key: string) {
    if (this.key !== key) {
      this.key = key;
      this.generation++;
    }
    return this.generation;
  }
  current(token: number) {
    return this.key !== "" && token === this.generation;
  }
  invalidate(token: number) {
    if (this.current(token)) {
      this.key = "";
      this.generation++;
    }
  }
}
export function canRecoverBanner(
  returned: boolean,
  failed: boolean,
  attempts: number,
  lastFailure: number,
  now: number,
) {
  return returned && failed && attempts >= 2 && now - lastFailure >= 60000;
}
