import { expect, it, vi } from "vitest";

const { rpc, withLoading } = vi.hoisted(() => ({
  rpc: vi.fn(),
  withLoading: vi.fn((_id: string, _label: string, p: Promise<unknown>) => p),
}));
vi.mock("../../lib/supabase", () => ({ supabase: { rpc } }));
vi.mock("../../lib/loadingRegistry", () => ({ withLoading }));

import { fetchSourcePauses } from "../layerSourcePauses";

it("函式還沒套用時回空陣列，交給載入提示的也不是錯誤", async () => {
  rpc.mockResolvedValue({ data: null, error: { code: "PGRST202", message: "Could not find the function" } });
  await expect(fetchSourcePauses()).resolves.toEqual([]);
  await expect(withLoading.mock.calls[0]![2]).resolves.toMatchObject({ error: null });
});
