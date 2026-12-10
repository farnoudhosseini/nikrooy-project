// farnoudhosseini */ The smallest set of types `bun test` needs, so the tests typecheck without a new package.
declare module "bun:test" {
  type Run = () => void | Promise<void>;

  export function test(name: string, run: Run): void;
  export function beforeAll(run: Run): void;
  export function afterAll(run: Run): void;

  export function expect(value: unknown): {
    toBe(expected: unknown): void;
    toEqual(expected: unknown): void;
    toBeTruthy(): void;
    toBeFalsy(): void;
    toBeGreaterThan(expected: number): void;
    toBeLessThan(expected: number): void;
  };
}
