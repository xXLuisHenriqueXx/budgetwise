import * as Haptics from "expo-haptics";

import {
  triggerLightImpact,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from "@/utils/haptics";

jest.mock("expo-haptics", () => ({
  selectionAsync: jest.fn().mockResolvedValue(undefined),
  impactAsync: jest.fn().mockResolvedValue(undefined),
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: { Light: "light" },
  NotificationFeedbackType: { Success: "success", Warning: "warning" },
}));

describe("haptics utils", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("triggers selection, light impact, success, and warning haptics safely", async () => {
    await triggerSelectionHaptic();
    await triggerLightImpact();
    await triggerSuccessHaptic();
    await triggerWarningHaptic();

    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenCalledWith("light");
    expect(Haptics.notificationAsync).toHaveBeenCalledWith("success");
    expect(Haptics.notificationAsync).toHaveBeenCalledWith("warning");
  });

  it("does not throw if native haptics module rejects", async () => {
    (Haptics.selectionAsync as jest.Mock).mockRejectedValueOnce(
      new Error("unsupported device"),
    );

    await expect(triggerSelectionHaptic()).resolves.toBeUndefined();
  });
});
