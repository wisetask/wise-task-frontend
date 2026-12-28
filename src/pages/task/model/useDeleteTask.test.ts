import { beforeEach, describe, expect, it, vi } from "vitest";
import { apolloClient } from "@/shared/api";
import { useDeleteTask } from "./useDeleteTask";

vi.mock("@/shared/api", () => ({
  apolloClient: { mutate: vi.fn() },
  graphql: (source: string) => source,
}));

describe("useDeleteTask", () => {
  beforeEach(() => {
    vi.mocked(apolloClient.mutate).mockReset();
  });

  it("удаляет текущую задачу и сообщает об этом", async () => {
    vi.mocked(apolloClient.mutate).mockResolvedValue({ data: { deleteTask: "t2" } });
    let taskId = "t1";
    const onDeleted = vi.fn();
    const { deleting, remove } = useDeleteTask(() => taskId, onDeleted);
    taskId = "t2";

    const removing = remove();
    expect(deleting.value).toBe(true);
    await removing;

    expect(vi.mocked(apolloClient.mutate).mock.calls[0][0].variables).toEqual({ id: "t2" });
    expect(onDeleted).toHaveBeenCalledOnce();
    expect(deleting.value).toBe(false);
  });

  it("после ошибки закрывает подтверждение и показывает текст", async () => {
    vi.mocked(apolloClient.mutate).mockRejectedValue(new Error("сеть"));
    const onDeleted = vi.fn();
    const { confirming, errorText, remove } = useDeleteTask(() => "t1", onDeleted);
    confirming.value = true;

    await remove();

    expect(onDeleted).not.toHaveBeenCalled();
    expect(confirming.value).toBe(false);
    expect(errorText.value).not.toBe("");
  });
});
